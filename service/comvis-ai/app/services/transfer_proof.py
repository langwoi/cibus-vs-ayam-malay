from app.core.supabase_client import supabase

TABLE = "transfer_proofs"
def find_proof_by_reference(reference_number:str) -> dict | None:
    cleaned = reference_number.strip()
    if not cleaned :
        return None
    response = (
        supabase.table(TABLE)
        .select("id, bank_name, reference_number, amount, source_ref, created_at")
        .eq("reference_number",cleaned)
        .limit(1)
        .execute()
    )
    return response.data[0] if response.data else None

def save(data:dict, source_ref:str | None = None) -> None:
    payload = {
        "bank_name":data.get("bank_name"),
        "reference_number": (data.get("reference_number") or "").strip() or None,
        "amount": data.get("amount"),
        "tx_status": data.get("tx_status"),
        "tx_datetime": data.get("tx_datetime"),
        "sender_name": data.get("sender_name"),
        "recipient_name": data.get("recipient_name"),
        "source_ref": source_ref,
    }
    supabase.table(TABLE).insert(payload).execute()