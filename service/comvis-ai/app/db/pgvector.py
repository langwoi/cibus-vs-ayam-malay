import asyncpg

async def init_db(
        database_url: str,
        min_size: int = 1,
        max_size:int =5,
        timeout_sec: float = 5.0
) -> tuple[asyncpg.Pool | None,str]:
    if not database_url.strip():
        return None, "not_configured"

    try:
        pool = await asyncpg.create_pool(
            dsn=database_url,
            min_size =min_size,
            max_size = max_size,
            timeout = timeout_sec,
            command_timeout = timeout_sec,
            statement_cache_size = 0,
        )
    except Exception:
        return None,"down"

    status = await check_db(pool,configured=True, timeout_sec=timeout_sec)
    return pool,status

async def check_db(
        pool: asyncpg.Pool | None,
    configured: bool,
    timeout_sec: float = 3.0,
) -> str:
    if not configured:
        return "not_configured"
    if pool is None:
        return "down"

    try:
        async with pool.acquire(timeout=timeout_sec) as conn:
            await conn.fetchval("SELECT 1", timeout=timeout_sec)
            has_vector = await conn.fetchval(
                "SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'vector')",
                timeout=timeout_sec,
            )
            return "up" if has_vector else "extension_missing"
    except Exception:
        return "down"


async def close_db(pool: asyncpg.Pool | None) -> None:
    if pool is not None:
        await pool.close()