from app.core.supabase_client import supabase

TABLE = "image_hashes"

def fetch_hash(image_type: str) -> list[str]:
    response = (
        supabase.table(TABLE)
        .select("phash")
        .eq("image_type",image_type)
        .execute()
    )
    return [row["phash"] for row in response.data]

def save_hash(image_type: str, phash:str, source_ref:str | None = None, embedding: list[float] | None = None) -> None:
    payload = {
        "image_type": image_type,
        "phash": phash,
        "source_ref": source_ref,
    }
    if embedding is not None:
        payload["embedding"] = embedding
    supabase.table(TABLE).insert(payload).execute()

def match_embebed(query_embedding:list[float], image_type:str,match_count:int = 5)-> list[dict]:
    response = supabase.rpc(
        "match_image_embeddings",
        {
            "query_embedding":query_embedding,
            "match_image_type": image_type,
            "match_count":match_count,
        },
    ).execute()
    return response.data or []