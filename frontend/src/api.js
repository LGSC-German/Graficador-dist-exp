const BASE = import.meta.env.VITE_API_BASE || "/api/v1/distributions";

export async function getInfo(id) {
  const r = await fetch(`${BASE}/${id}/info`);
  if (!r.ok) throw new Error("No se pudo obtener la información");
  return r.json();
}

export async function evaluate(id, payload) {
  const r = await fetch(`${BASE}/${id}/evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || "Error desconocido");
  return data;
}