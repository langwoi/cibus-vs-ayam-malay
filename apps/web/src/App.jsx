import { useEffect } from "react";
import { api } from "./lib/api.js";
import { useState } from "react";

export default function app(){
  const [status,setStatus] = useState("Memuatt.....");
  useEffect(() => {
    api.get('/health')
    .then((d)=> setStatus(d.status))
    .catch((e) => setStatus("Gagal:"+e.message));
  },[]);
  return <h1>API: {status}</h1>
}