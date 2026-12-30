import "server-only";

const DEFAULT_COMVIS_API_URL = "http://127.0.0.1:8001";

export async function auditComvisImage({
  file,
  imageType,
  expectedAmount,
  expectedRecipient,
  sourceRef,
}) {
  const baseUrl = (
    process.env.COMVIS_API_URL || DEFAULT_COMVIS_API_URL
  ).replace(/\/+$/, "");
  let endpoint;

  try {
    const parsedUrl = new URL(baseUrl);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("URL harus memakai HTTP atau HTTPS.");
    }
    endpoint = `${baseUrl}/audit`;
  } catch (error) {
    throw new Error(
      "COMVIS_API_URL tidak valid. Gunakan URL HTTP/HTTPS layanan computer vision.",
      { cause: error },
    );
  }

  const formData = new FormData();
  formData.set("file", file, file.name);
  formData.set("image_type", imageType);
  if (expectedAmount !== undefined && expectedAmount !== null) {
    formData.set("expected_amount", String(expectedAmount));
  }
  if (expectedRecipient) {
    formData.set("expected_reciptient", expectedRecipient);
  }
  formData.set("source_ref", sourceRef);

  const headers = {};
  if (process.env.COMVIS_API_KEY) {
    headers["X-API-Key"] = process.env.COMVIS_API_KEY;
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    throw new Error(
      "Layanan computer vision tidak merespons. Pastikan servicenya berjalan dan COMVIS_API_URL benar.",
      { cause: error },
    );
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error(
      `Layanan computer vision mengirim respons yang tidak valid (HTTP ${response.status}).`,
      { cause: error },
    );
  }

  if (!response.ok) {
    const detail =
      typeof result?.detail === "string" ? result.detail : response.statusText;
    throw new Error(
      `Analisis computer vision gagal (HTTP ${response.status}): ${detail}`,
    );
  }

  if (
    !result ||
    typeof result.score !== "number" ||
    !Number.isFinite(result.score) ||
    result.score < 0 ||
    result.score > 1 ||
    !["safe", "need_review", "high_risk"].includes(result.verdict) ||
    !Array.isArray(result.signals) ||
    !Array.isArray(result.reasons)
  ) {
    throw new Error("Format respons computer vision tidak sesuai.");
  }

  return result;
}
