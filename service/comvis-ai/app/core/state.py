from dataclasses import dataclass,field
from typing import Any

@dataclass
class ServiceState:
    db_pool:Any = None
    db_configured:bool = False
    pgvector_status:str = "not_configured"
    clip_status: str = "pending"
    ocr_status: str = "pending"
    reverse_search_status: str = "not_configured"
    models: dict[str,Any] = field(default_factory=dict)

    hash_store: dict[str, list[str]] = field(
        default_factory=lambda: {
            "item_photo": [],
            "transfer_proof": [],
        }
    )