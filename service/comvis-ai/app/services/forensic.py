from io import BytesIO
import numpy as np
from PIL import Image, ImageChops, UnidentifiedImageError
from PIL.ExifTags import TAGS
from app.schema.response import Signal

EDITING_SOFTWARE_KEYWORD = (
    "photoshop",
    "gimp",
    "canva",
    "lightroom",
    "snapseed",
    "piscart",
    "pixellab",
    "adobe",
)
METADATA_KEYWORDS = (
    "photoshop",
    "gimp",
    "canva",
    "lightroom",
    "snapseed",
    "piscart",
    "pixellab",
)
RAW_BYTES_KEYWORDS = (
    "photoshop",
    "gimp",
    "canva",
    "lightroom",
    "snapseed",
    "piscart",
    "pixellab",
)

def find_keyword(text:str, keywords:tuple[str,...])-> str | None:
    text_lower = text.lower()
    for keyword in keywords:
        if keyword in text_lower:
            return keyword
        return None

def scan_img_info(img: Image.Image) -> str|None:
    for key,value in img.info.items():
        if key == "icc_profile":
            continue
        if isinstance(value,bytes):
            decoded = value.decode("utf-8", errors="ignore")
        elif isinstance(value, str):
            decoded = value
        else:
            continue
        matched = find_keyword(decoded,METADATA_KEYWORDS)
        if matched:
            return matched
        return None

def scan_raw_bytes(image_bytes: bytes) -> str |None:
    if not image_bytes:
        return None
    data_lower = image_bytes.lower()
    for keyword in RAW_BYTES_KEYWORDS:
        if keyword.encode("utf-8") in data_lower:
            return keyword
    return None

def analyze_exif(img: Image.Image, image_bytes: bytes = b"") -> Signal:
    exif = img.getexif()
    parsed_exif = {
        TAGS.get(tag_id, str(tag_id)): value
        for tag_id, value in exif.items()
    }
    raw_software = parsed_exif.get("Software")
    raw_datetime = parsed_exif.get("DateTime")
    software = str(raw_software) if raw_software is not None else None
    datetime_url = str(raw_datetime) if raw_datetime is not None else None
    has_camera_info = any(parsed_exif.get(tag) is not None for tag in ("make","model","DateTime"))

    matched_editor,detected_via = None,None
    if software:
        matched_editor = find_keyword(software,EDITING_SOFTWARE_KEYWORD)
        if matched_editor:
            detected_via = "exif_software"
    if not matched_editor:
        matched_editor = scan_img_info(img)
        if matched_editor:
            detected_via = "img_info"
    if not matched_editor:
        matched_editor = scan_raw_bytes(image_bytes)
        if matched_editor:
            detected_via = "raw_metadata"
        
        edited_tag = matched_editor is not None 
        if edited_tag:
            risk = 0.85
        elif not exif or not has_camera_info:
            risk = 0.25
        else:
            risk = 0.0

        return Signal(
            name="exif_metadata",
            module="forensic",
            risk_value=risk,
            weight=0.15,
            status="ok",
            detail={
                "has_exif": bool(exif),
                "has_camera_info": has_camera_info,
                "software": software,
                "datetime": datetime_url,
                "edited_tag": edited_tag,
                "detected_editor":matched_editor,
                "detected_via":detected_via,
            },
        )

    return Signal(
        name="exif_metadata",
        module="forensic",
        risk_value=0.0,
        weight=0.15,
        status="ok",
        detail={
            "has_exif": True,
            "software": None,
            "datetime": datetime_url,
            "edited_tag": False,
        },
    )


def analyze_ela(img: Image.Image, original_format: str) -> Signal:
    rgb_img = img.convert("RGB")
    buffer = BytesIO()
    rgb_img.save(buffer, format="JPEG", quality=90)
    buffer.seek(0)

    with Image.open(buffer) as resaved_raw:
        resaved_img = resaved_raw.convert("RGB")
    diff_img = ImageChops.difference(rgb_img, resaved_img)
    diff_array = np.asarray(diff_img, dtype=np.float32)
    mean_diff = float(diff_array.mean())
    std_diff = float(diff_array.std())
    max_diff = float(diff_array.max())
    raw_risk = (std_diff/15.0) * 0.7 + (max_diff / 255.0) * 0.3
    risk = round(min(max(raw_risk,0.0), 1.0),4)

    return Signal(
        name="ela_analysis",
        module="forensic",
        risk_value=risk,
        weight=0.25,
        status="ok",
        detail={
            "format": original_format,
            "mean_diff": round(mean_diff, 4),
            "std_diff": round(std_diff, 4),
            "max_diff": round(max_diff, 4),
        },
    )


def analyze_forensic(image_bytes: bytes) -> list[Signal]:
    try:
        with Image.open(BytesIO(image_bytes)) as img:
            original_format = img.format or "UNKNOWN"
            exif_signal = analyze_exif(img,image_bytes)
            ela_signal = analyze_ela(img, original_format)
            return [exif_signal, ela_signal]
    except (UnidentifiedImageError, OSError):
        return [
            Signal(
                name="exif_metadata",
                module="forensic",
                risk_value=0.0,
                weight=0.15,
                status="error",
                detail={"error": "Gambar Tidak Bisa Diakses"},
            ),
            Signal(
                name="ela_analysis",
                module="forensic",
                risk_value=0.0,
                weight=0.25,
                status="error",
                detail={"error": "Gambar Tidak Bisa Dibaca"},
            ),
        ]