import { createApiClient } from "@escrow/api-client";

export const api = createApiClient({
    baseUrl:import.meta.env.VITE_API_URL ?? "http://localhost:8000/api",
    getToken:()=> localStorage.getItem("token"),
});