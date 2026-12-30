from functools import lru_cache
from io import BytesIO
import torch
from PIL import Image,ImageOps
from transformers import CLIPModel, CLIPProcessor
from app.schema.response import Signal

MODEL_NAME = "openai/clip-vit-base-patch32"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

@lru_cache(maxsize=1)
def load_clip()->tuple[CLIPModel,CLIPProcessor]:
    processor = CLIPProcessor.from_pretrained(MODEL_NAME)
    model = CLIPModel.from_pretrained(MODEL_NAME).to(DEVICE)
    model.eval()
    return model, processor

def compute_embedding(image_bytes: bytes) -> list[float]:
    with Image.open(BytesIO(image_bytes)) as raw_img:
        img = ImageOps.exif_transpose(raw_img).convert("RGB")

    model,processor = load_clip()
    input = processor(images=img, return_tensors="pt")
    input = {k: v.to(DEVICE) for k, v in input.items()}

    with torch.no_grad():
        features = model.get_image_features(**input)
        if not isinstance(features,torch.Tensor):
            features = features.pooler_output
        features = features / features.norm(dim=1, keepdim=True)

        return [float(x) for x in features[0].cpu().tolist()]

def analyze_embedding(matches: list[dict], image_type: str)-> Signal:
    if not matches:
        return Signal(
            name="embedding-duplicate",
            module="duplicate",
            risk_value=0.0,
            weight=0.25,
            status="ok",
            detail={
                "max_similarity":None,
                "is_visually_similar":False,
                "matched_source_ref":None,
            }
        )
    best = matches[0]
    similarity = float(best["similarity"])

    if image_type == "transfeer_proof":
        high_thresh, mid_thresh = 0.98,0.95
    else:
        high_thresh,mid_thresh = 0.93,0.85

    if similarity >= high_thresh:
        risk = 0.90
        is_similar = True
    elif similarity >= mid_thresh:
        risk = 0.55
        is_similar = True
    else:
        risk = 0.0
        is_similar = False

    return Signal(
        name="embedding_duplicate",
        module="duplicate",
        risk_value=risk,
        weight=0.25,
        status="ok",
        detail={
            "max_similarity": round(similarity, 4),
            "is_visually_similar": is_similar,
            "matched_source_ref": best.get("source_ref"),
        }
    )
