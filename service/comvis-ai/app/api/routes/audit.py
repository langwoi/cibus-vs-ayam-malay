import secrets
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    Header,
    HTTPException,
    UploadFile,
    status,
)
from PIL import UnidentifiedImageError

from app.core.config import get_settings
from app.schema.response import Signal, auditResponse
from app.services.duplicte import analyze_duplicate
from app.services.embedding import analyze_embedding, compute_embedding
from app.services.forensic import analyze_forensic
from app.services.hash_repo import fetch_hash, match_embebed, save_hash
from app.services.ocr import analyze_transferProof, extract_transfer
from app.services.scoring import calculate_score, determine_verdict
from app.services.transfer_proof import find_proof_by_reference, save

router = APIRouter(prefix="/audit", tags=["audit"])

async def require_comvis_api_key(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> None:
    settings = get_settings()
    expected_api_key = settings.comvis_api_key.strip()
    if not expected_api_key:
        if settings.app_env.lower() in {"development", "dev", "local", "test"}:
            return
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="COMVIS_API_KEY is not configured.",
        )
    if not x_api_key or not secrets.compare_digest(x_api_key, expected_api_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key.",
        )


@router.post(
    "",
    response_model=auditResponse,
    dependencies=[Depends(require_comvis_api_key)],
)
async def audit_image(
    file: UploadFile = File(...),
    image_type: Literal["item_photo", "transfer_proof"] = Form(...),
    expected_amount: int | None = Form(default=None),
    expected_reciptient: str | None = Form(default=None),
    source_ref: str | None = Form(default=None)
) -> auditResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image",
        )

    image_bytes = await file.read()
    signals = analyze_forensic(image_bytes)
    existing_hashes = fetch_hash(image_type)
    dup_signal = analyze_duplicate(image_bytes, existing_hashes)
    signals.append(dup_signal)

    current_embedding = None
    try:
        current_embedding = compute_embedding(image_bytes)
        matches = match_embebed(current_embedding, image_type)
        embed_signal = analyze_embedding(matches, image_type)
    except (UnidentifiedImageError, OSError):
        embed_signal = Signal(
            name="embedding_duplicate",
            module="duplicate",
            risk_value=0.0,
            weight=0.25,
            status="error",
            detail={"error": "Gambar Tidak bisa dibaca"},
        )
    signals.append(embed_signal)

    proof_data = None
    dup_row = None

    if image_type == "transfer_proof":
        try:
            proof_data = extract_transfer(image_bytes)
            dup_row = (
                find_proof_by_reference(proof_data.reference_number)
                if proof_data.reference_number
                else None
            )
            ocr_signal = analyze_transferProof(
                proof_data,
                duplicate_ref_row=dup_row,
                expected_amount=expected_amount,
                expected_reciptient=expected_reciptient,
            )
            if proof_data.is_transfer and dup_row is None:
                save(proof_data.model_dump(), source_ref=source_ref)
        except Exception as exc:
            ocr_signal = Signal(
                name="transfer_proof_ocr",
                module="ocr",
                risk_value=0.0,
                weight=0.35,
                status="error",
                detail={"error": str(exc)},
            )
    else:
        ocr_signal = Signal(
            name="transfer_proof_ocr",
            module="ocr",
            risk_value=0.0,
            weight=0.0,
            status="skipped",
            detail={"reason": "Hanya aktif untuk image_type=transfer_proof"},
        )
   
    signals.append(ocr_signal)
    should_save = dup_signal.status == "ok" and (
        image_type == "item_photo"
        or (
            ocr_signal.status == "ok"
            and proof_data is not None
            and proof_data.is_transfer
            and dup_row is None
        )
    )
    if should_save:
         save_hash(
                    image_type,
                    dup_signal.detail["phash"],
                    embedding=current_embedding,
                    source_ref=source_ref
                    )
        
    score = calculate_score(signals)
    verdict, reasons = determine_verdict(score,signals,image_type)

    return auditResponse(
        score=score,
        verdict=verdict,
        image_type=image_type,
        signals=signals,
        reasons=reasons
    )   