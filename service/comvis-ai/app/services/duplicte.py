from io import BytesIO
import imagehash
from PIL import Image,UnidentifiedImageError
from app.schema.response import Signal

def compute_phash(image_bytes:bytes) -> str:
    with Image.open(BytesIO(image_bytes)) as img:
        return str(imagehash.phash(img))

def hamming_distance(hash_a: str, hash_b:str)-> int:
    return int(imagehash.hex_to_hash(hash_a) - imagehash.hex_to_hash(hash_b))

def analyze_duplicate(image_bytes:bytes, existing_hashes: list[str]) ->Signal:
    try:
        current_hash = compute_phash(image_bytes)
    except (UnidentifiedImageError, OSError) :
        return Signal (
            name="phash_duplicate",
            module="duplicate",
            risk_value = 0.0,
            weight=0.35,
            status="error",
            detail={"error": "Gambar Tidak Bisa Dibaca"}
        )
    if not existing_hashes:
        min_distance = None
        risk = 0.0
        is_duplicate = False
    else:
        min_distance = min(hamming_distance(current_hash,h)for h in existing_hashes)
        if min_distance <= 5:
            risk = 0.95
            is_duplicate = True
        elif min_distance <= 10:
            risk = 0.65
            is_duplicate = True
        else:
            risk = 0.0
            is_duplicate = False
    return Signal(
        name="phash_duplicate",
        module="duplicate",
        risk_value=risk,
        weight=0.35,
        status="ok",
        detail={
            "phash": current_hash,
            "min_distance":min_distance,
            "is_duplicate":is_duplicate
        }
    )