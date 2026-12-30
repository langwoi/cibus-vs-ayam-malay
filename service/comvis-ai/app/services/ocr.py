import os
import re
from io import BytesIO
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
from pydantic import BaseModel,Field
from app.schema.response import Signal

ENV = Path(__file__).resolve().parents[2]/".env"
load_dotenv(dotenv_path=ENV,encoding="utf-8-sig")

PROMPT = """
Kamu adalah sistem OCR untuk audit bukti transfer bank dan e-wallet Indonesia.
Ekstrak informasi dari gambar secara akurat. Jangan menebak nilai yang tidak terbaca; isi null jika tidak terlihat.
- Untuk amount: kembalikan angka rupiah bulat tanpa titik, koma, atau Rp (contoh: 150000). Abaikan biaya admin jika terpisah, ambil nominal transfer utama.
- Untuk tx_status: gunakan salah satu dari: "berhasil", "pending", "gagal", atau "tidak_jelas".
- Untuk reference_number: ambil nomor referensi / ID transaksi / RRn / kode transaksi apa adanya.
- Jika gambar bukan bukti transfer / bukan struk pembayaran / hanya chat, set is_transfer = false.
""".strip()

class transferProof(BaseModel):
    is_transfer:bool = Field(
        description="True jika gambar adalah struk/screnshoot bukti transfer"
    )
    bank_name:str | None = Field(default=None, description="Nama Bank atau pembayaran")
    reference_number:str | None = Field(default=None, description="nomer referensi atau id Transaksi")
    amount:int | None = Field(default=None, description="Nominal Transfer utama dalam struk")
    tx_status:str | None = Field(default="Tidak Jelas",description="Status Transaksi: Berhasil,Pending,Gagal atau Tidak jelas")
    tx_datetime:str | None = Field(default=None,description="Tanggal dan jam transaksi seperti ditulis")
    sender_name:str | None = Field(default=None,description="Nama Penjual Jika Terlihat")
    recipient_name:str | None = Field(default=None,description="Nama pembeli Merchant Jika Terlihat")

def getClient()->tuple[genai.Client, str]:
    api_key = os.getenv("GEMINI_API")
    model = os.getenv("GEMINI_MODEL")
    if not api_key or not model:
        raise RuntimeError("gemini api/ model tidak dapat diload dikarenakan error")
    return genai.Client(api_key=api_key),model

def detect_mimeType(image_bytes: bytes)-> str:
    with Image.open(BytesIO(image_bytes)) as img:
        fmt = (img.format or "JPEG").upper()
    mapping = {
        "JPEG":"image/jpeg",
        "PNG":"image/png",
        "WEBP":"image/webp"
    }
    return mapping.get(fmt,"image/jpeg")

def extract_transfer(image_bytes:bytes)-> transferProof:
    client,model = getClient()
    mimeType = detect_mimeType(image_bytes)
    image_part = types.Part.from_bytes(data=image_bytes, mime_type=mimeType)
    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=transferProof,
    )
    response = client.models.generate_content(
        model=model,
        contents=[PROMPT,image_part],
        config=config,
    )
    return transferProof.model_validate_json(response.text)

def recipient_match(extraced:str | None, expected:str)-> bool:
    if not extraced:
        return False
    norm_extracted = extraced.lower()
    expected_token = [
        token
        for token in re.findall(r"[a-z0-9]+", expected.lower())
        if len(token) >= 2
    ]
    if not expected_token:
        return False
    matched = 0
    for token in expected_token:
        prefix = token[:2]
        if prefix in norm_extracted:
            matched+=1
    return matched / len(expected_token) >= 0.5

def analyze_transferProof(
    data:transferProof,
    duplicate_ref_row:dict|None = None,
    expected_amount:int |None = None,
    expected_reciptient: str|None = None,
) -> Signal:
    flags:list[str] = []
    risk = 0.0

    def add_flag(label:str, flag_risk:float)-> None:
        nonlocal risk
        flags.append(label)
        risk = max(risk,flag_risk)
    if not data.is_transfer:
        add_flag("not_transfer_proof",0.85)
    else:
        status_norm =(data.tx_status or "").strip().lower()
        if status_norm != "berhasil" :
            status_flag = re.sub(r"[^a-z0-9]+", "_", status_norm).strip("_")
            add_flag(f"status_{status_flag or 'tidak_jelas'}", 0.75)
        if data.amount is None:
            add_flag("amount_unreadable",0.45)
        elif expected_amount is not None and data.amount != expected_amount:
            add_flag("amount_mismatch",0.95)
        if not data.reference_number:
            add_flag("reference_is_missing",0.40)
        elif  duplicate_ref_row is not None:
            add_flag("duplicate_reference_number", 0.95)

        if expected_reciptient:
            if not recipient_match(data.recipient_name,expected_reciptient):
                add_flag("recipient_mismatch",0.80)
    return Signal(
        name="transfer_proof_ocr",
        module="ocr",
        risk_value=risk,
        weight=0.35,
        status="ok",
        detail={
            "extracted":data.model_dump(),
            "flags":flags,
            "expected_amount":expected_amount,
            "expected_recipient":expected_reciptient,
            "duplicate_ref_source": duplicate_ref_row.get("source_ref") if duplicate_ref_row else None,
        },
    )