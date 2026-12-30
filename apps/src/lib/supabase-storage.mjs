import "server-only";

const PHOTO_EXTENSIONS = {
  "image/jpeg": {
    extension: "jpg",
    signature: (bytes) =>
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    signature: (bytes) =>
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  "image/webp": {
    extension: "webp",
    signature: (bytes) =>
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP",
  },
};
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_SIGNED_URL_SECONDS = 60 * 60;

function getStorageConfig() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "transaction-evidence";

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Supabase Storage belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.",
    );
  }

  let baseUrl;
  try {
    baseUrl = new URL(supabaseUrl);
  } catch {
    throw new Error("SUPABASE_URL tidak valid.");
  }
  if (
    baseUrl.protocol !== "https:" &&
    !(baseUrl.protocol === "http:" && ["localhost", "127.0.0.1"].includes(baseUrl.hostname))
  ) {
    throw new Error("SUPABASE_URL harus menggunakan HTTPS.");
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(bucket)) {
    throw new Error("SUPABASE_STORAGE_BUCKET tidak valid.");
  }

  return {
    baseUrl: baseUrl.origin,
    serviceRoleKey,
    bucket,
  };
}

function getObjectUrl(baseUrl, bucket, path, operation = "object") {
  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${baseUrl}/storage/v1/${operation}/${encodeURIComponent(bucket)}/${encodedPath}`;
}

function getHeaders(serviceRoleKey) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
}

export async function validateTransactionPhoto(photo) {
  if (!(photo instanceof File) || photo.size === 0 || photo.size > MAX_PHOTO_SIZE) {
    throw new Error("Foto harus berukuran maksimal 5 MB.");
  }

  const photoType = PHOTO_EXTENSIONS[photo.type];
  if (!photoType) {
    throw new Error("Format foto harus JPG, PNG, atau WebP.");
  }
  const signature = Buffer.from(await photo.slice(0, 12).arrayBuffer());
  if (!photoType.signature(signature)) {
    throw new Error("Isi file tidak cocok dengan format fotonya.");
  }
  return photoType;
}

export async function uploadTransactionPhoto(path, photo) {
  const { baseUrl, serviceRoleKey, bucket } = getStorageConfig();
  const response = await fetch(getObjectUrl(baseUrl, bucket, path), {
    method: "POST",
    headers: {
      ...getHeaders(serviceRoleKey),
      "Content-Type": photo.type,
      "x-upsert": "false",
    },
    body: new Uint8Array(await photo.arrayBuffer()),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Foto gagal diunggah ke Supabase Storage (HTTP ${response.status}). Pastikan bucket "${bucket}" tersedia.`,
    );
  }
}

export async function createTransactionPhotoUrl(path) {
  const { baseUrl, serviceRoleKey, bucket } = getStorageConfig();
  const response = await fetch(
    getObjectUrl(baseUrl, bucket, path, "object/sign"),
    {
      method: "POST",
      headers: {
        ...getHeaders(serviceRoleKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: MAX_SIGNED_URL_SECONDS }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Tautan foto tidak dapat dibuat dari Supabase Storage (HTTP ${response.status}).`,
    );
  }

  const result = await response.json();
  if (typeof result.signedURL !== "string" || !result.signedURL) {
    throw new Error("Supabase Storage mengembalikan tautan foto yang tidak valid.");
  }

  return new URL(result.signedURL, `${baseUrl}/`).toString();
}

export async function deleteTransactionPhoto(path) {
  const { baseUrl, serviceRoleKey, bucket } = getStorageConfig();
  const response = await fetch(
    `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}`,
    {
      method: "DELETE",
      headers: {
        ...getHeaders(serviceRoleKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: [path] }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Foto gagal dibersihkan dari Supabase Storage (HTTP ${response.status}).`,
    );
  }
}

