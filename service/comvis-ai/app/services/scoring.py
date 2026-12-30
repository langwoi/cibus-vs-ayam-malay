from app.schema.response import Signal

CRITICAL_OCR_FLAGS = {
    "amount_mismatch": 0.95,
    "duplicate_reference_number": 0.95,
    "not_transfer_proof": 0.85,
    "recipient_mismatch": 0.80,
    "status_gagal": 0.80,
    "status_pending": 0.70,
}


def calculate_score(signals: list[Signal]) -> float:
    active = [signal for signal in signals if signal.status == "ok" and signal.weight > 0]
    total_weight = sum(s.weight for s in active)
    weighted = (
        sum(signal.risk_value * signal.weight for signal in active) / total_weight
        if total_weight > 0
        else 0.0
    )

    floor = 0.0
    for signal in active:
        if signal.module == "ocr":
            for flag in signal.detail.get("flags", []):
                floor = max(floor, CRITICAL_OCR_FLAGS.get(flag, 0.0))
        elif signal.module == "duplicate" and signal.detail.get("is_duplicate") is True:
            floor = max(floor, 0.85)

    return round(max(weighted, floor), 4)


def determine_verdict(
    score: float,
    signals: list[Signal],
    image_type: str,
) -> tuple[str, list[str]]:
    reasons: list[str] = []
    ocr_failed = False

    for signal in signals:
        if (
            signal.module == "ocr"
            and signal.status == "error"
            and image_type == "transfer_proof"
        ):
            ocr_failed = True
            reasons.append("ocr_unavailable")
        elif signal.module == "ocr" and signal.status == "ok":
            reasons.extend(signal.detail.get("flags", []))
        elif signal.module == "duplicate" and signal.status == "ok":
            if signal.detail.get("is_duplicate"):
                reasons.append("phash_duplicate")
            elif signal.detail.get("is_visually_similar"):
                reasons.append(
                    "visually_similar_template"
                    if image_type == "transfer_proof"
                    else "visually_similar_item"
                )

    reasons = list(dict.fromkeys(reasons))
    if score >= 0.70:
        return "high_risk", reasons
    if score >= 0.35 or ocr_failed:
        return "need_review", reasons
    return "safe", reasons
