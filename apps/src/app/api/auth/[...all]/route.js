import { toNextJsHandler } from "better-auth/next-js";
import { connection } from "next/server";
import { getAuth } from "@/lib/auth.mjs";

export const { GET, POST } = toNextJsHandler(async (request) => {
  await connection();

  let auth;
  try {
    auth = getAuth();
  } catch (error) {
    console.error("Better Auth gagal diinisialisasi.", error);
    return Response.json({ code: "AUTH_UNAVAILABLE" }, { status: 503 });
  }
  return auth.handler(request);
});
