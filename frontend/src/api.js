export async function calcularX0(lambda, prob) {
  const r = await fetch("/api/v1/distributions/exponential/x0", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      parameters: { lambda: lambda === "" ? null : Number(lambda) },
      rightTailProb: prob === "" ? null : Number(prob),
    }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || "Error desconocido");
  return data;
}