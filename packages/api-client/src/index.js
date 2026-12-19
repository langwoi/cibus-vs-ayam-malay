export class apiError extends Error {
    constructor(status,data){
        super(data?.message || `Requesttt Gagall (${status})`);
        this.status = status;
        this.data = data;
    }
}

export function createApiClient({baseUrl,getToken}){
    const root = baseUrl.replace(/\/$/,"");
    async function request(method,path,{body,params} = {}) {
        const query = params ? "?" + new URLSearchParams(params).toString() : "";
        const headers = {Accept:"application/json"};
        const token = getToken?.();
        if (token) headers.Authorization = `Bearer ${token}`;
        const isForm = body instanceof FormData;
        if (body && !isForm) headers ["content-Type"] = "application/json";
        const res = await fetch(root + path + query, {
            method,
            headers,
            body:body?(isForm ? body : JSON.stringify(body)) :  undefined,
        });
        const data = res.status === 204 ? null : await res.json().catch(() => null);
        if (!res.ok) throw new apiError(res.status,data);
        return data;
    }
    return {
        get:(path,params) => request("GET",path,{params}),
        post: (path, body) => request("POST", path, { body }),
        put: (path, body) => request("PUT", path, { body }),
        patch: (path, body) => request("PATCH", path, { body }),
        delete: (path) => request("DELETE", path),
    }
}