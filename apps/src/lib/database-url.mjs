export function validateDatabaseUrl(connectionString) {
  const url = connectionString ? URL.parse(connectionString) : null;
  if (!url || !["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("Isi .env dengan URI PostgreSQL yang valid.");
  }

  const isSupabase = url.hostname.endsWith(".pooler.supabase.com") || url.hostname.endsWith(".supabase.co");
  if (isSupabase && (!url.password || /^%5Byour-(?:database-)?password%5D$/i.test(url.password))) {
    throw new Error("Isi password database Supabase di bagian antara nama pengguna dan @ pada URI di .env.");
  }
}
