from functools import lru_cache
from pydantic_settings import BaseSettings,SettingsConfigDict

class setting(BaseSettings):
    model_config = SettingsConfigDict(
        env_file = ".env",
        env_file_encoding = "utf-8",
        extra = "ignore",
    )
    app_name:str = "comvis-ai"
    app_version: str = "0.1.0"
    app_env:str = "development"
    database_url: str = ""
    db_connect_timeout_sec: float = 5.0
    db_pool_min_size: int = 1
    db_pool_max_size: int = 5
    reverse_search_api_key: str = ""
    reverse_search_timeout_sec: float = 4.0
    comvis_api_key: str = ""
    strict_readiness: bool = False

@lru_cache
def get_settings() -> setting:
    return setting()