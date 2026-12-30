import os
from dotenv import load_dotenv
from supabase import Client,create_client

load_dotenv()
supabase_url=os.getenv("SUPABASE_URL")
supabase_api=os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_api:
    raise RuntimeError("SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi")

supabase:Client = create_client(supabase_url,supabase_api)