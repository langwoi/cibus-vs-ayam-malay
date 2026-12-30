from typing import Any, Literal
from pydantic import BaseModel, Field


class Signal(BaseModel):
    name: str
    module: Literal["duplicate", "forensic", "ocr", "reverse_search"]
    risk_value: float = Field(ge=0.0, le=1.0)
    weight: float
    status: Literal["ok", "skipped", "error"]
    detail: dict[str, Any] = Field(default_factory=dict)


class auditResponse(BaseModel):
    score: float = Field(ge=0.0, le=1.0)
    image_type: Literal["item_photo", "transfer_proof"]
    verdict: Literal["safe", "need_review", "high_risk"]
    reasons: list[str] = Field(default_factory=list)
    signals: list[Signal]
