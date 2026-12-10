import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import { calcularX0 } from "./api";

const css = `
  body { margin: 0; background: #f1f5f9; }
  .app { font-family: system-ui, sans-serif; color: #0f172a; max-width: 1100px; margin: 0 auto; padding: 24px; }
  .header h1 { margin: 0; font-size: 26px; }
  .header p { margin: 4px 0 20px; color: #475569; }
  .layout { display: grid; grid-template-columns: 320px 1fr; gap: 20px; }
  @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  .card { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,.1); }
  .card h3 { margin: 0 0 14px; font-size: 15px; color: #334155; text-transform: uppercase; letter-spacing: .04em; }
  .campo { margin-bottom: 16px; }
  .campo label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; }
  .campo input[type=text] { width: 100%; box-sizing: border-box; padding: 10px; font-size: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
  .campo input[type=text]:focus { outline: 2px solid #6366f1; border-color: #6366f1; }
  .campo input.err { border-color: #dc2626; }
  .campo input[type=range] { width: 100%; margin-top: 8px; accent-color: #6366f1; }
  .msg { color: #dc2626; font-size: 13px; margin-top: 4px; }
  button.calc { width: 100%; padding: 12px; font-size: 16px; font-weight: 600; color: #fff; background: #6366f1; border: 0; border-radius: 8px; cursor: pointer; }
  button.calc:disabled { background: #cbd5e1; cursor: not-allowed; }
  button.calc:hover:not(:disabled) { background: #4f46e5; }
  .derecha { display: flex; flex-direction: column; gap: 20px; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .kpi { background: #eef2ff; border-radius: 10px; padding: 14px; }
  .kpi span { display: block; font-size: 12px; color: #475569; }
  .kpi strong { font-size: 22px; color: #3730a3; }
  .momentos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  @media (max-width: 600px) { .momentos, .kpis { grid-template-columns: repeat(2, 1fr); } }
  .mom { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; text-align: center; }
  .mom span { display: block; font-size: 13px; color: #64748b; }
  .mom strong { font-size: 18px; }
  .tabs { display: flex; gap: 8px; margin-bottom: 12px; }
  .tabs button { padding: 6px 14px; border: 1px solid #cbd5e1; background: #fff; border-radius: 999px; cursor: pointer; }
  .tabs button.on { background: #6366f1; color: #fff; border-color: #6366f1; }
  .vacio { text-align: center; color: #64748b; padding: 60px 0; }
  .error { background: #fef2f2; color: #b91c1c; padding: 12px; border-radius: 8px; margin-top: 12px; }
`;

const soloPositivos = (v) => /^\d*\.?\d*$/.test(v);

export default function App() {
  const [lambda, setLambda] = useState("2");
  const [prob, setProb] = useState("0.1");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [vista, setVista] = useState("pdf");

  const lambdaNum = Number(lambda);
  const probNum = Number(prob);

  const errorLambda =
    lambda === "" ? "λ es obligatorio" :
    !(lambdaNum > 0) ? "λ debe ser mayor que 0" : "";
  const errorProb =
    prob === "" ? "a es obligatorio" :
    !(probNum > 0 && probNum <= 1) ? "a debe estar en el intervalo (0, 1]" : "";
  const valido = !errorLambda && !errorProb;

  const cambiarLambda = (e) => {
    const v = e.target.value;
    if (v === "" || soloPositivos(v)) setLambda(v);
  };
  const cambiarProb = (e) => {
    const v = e.target.value;
    if (v === "" || soloPositivos(v)) setProb(v !== "" && Number(v) > 1 ? "1" : v);
  };

  const calcular = async () => {
    setError("");
    setCargando(true);
    try {
      setResult(await calcularX0(lambda, prob));
    } catch (e) {
      setError(e.message);
      setResult(null);
    } finally {
      setCargando(false);
    }
  };

  // Datos de la gráfica: "cola" solo tiene valor donde x >= x0 (área sombreada)
  const datos = result
    ? result.series.map((p) => ({
        ...p,
        cola: p.x >= result.x0 ? p.pdf : null,
        colaCdf: p.x >= result.x0 ? p.cdf : null,
      }))
    : [];

  return (
    <div className="app">
      <style>{css}</style>

      <div className="header">
        <h1>Distribución Exponencial</h1>
        <p>Dado λ y a = P(X &gt; x0), calcula x0, los momentos y la gráfica.</p>
      </div>

      <div className="layout">
        {/* ---------- Parámetros ---------- */}
        <div className="card">
          <h3>Parámetros</h3>

          <div className="campo">
            <label>λ (tasa)</label>
            <input
              type="text" inputMode="decimal" value={lambda}
              onChange={cambiarLambda} className={errorLambda ? "err" : ""}
            />
            {errorLambda && <div className="msg">{errorLambda}</div>}
          </div>

          <div className="campo">
            <label>a = P(X &gt; x0)</label>
            <input
              type="text" inputMode="decimal" value={prob}
              onChange={cambiarProb} className={errorProb ? "err" : ""}
            />
            <input
              type="range" min="0.01" max="1" step="0.01"
              value={probNum > 0 && probNum <= 1 ? probNum : 0.01}
              onChange={(e) => setProb(e.target.value)}
            />
            {errorProb && <div className="msg">{errorProb}</div>}
          </div>

          <button className="calc" onClick={calcular} disabled={!valido || cargando}>
            {cargando ? "Calculando..." : "Calcular"}
          </button>

          {error && <div className="error">{error}</div>}
        </div>

        {/* ---------- Resultados ---------- */}
        <div className="derecha">
          {!result ? (
            <div className="card vacio">
              Captura λ y a, y pulsa <strong>Calcular</strong> para ver los resultados.
            </div>
          ) : (
            <>
              <div className="kpis">
                <div className="kpi"><span>x0</span><strong>{result.x0}</strong></div>
                <div className="kpi"><span>P(X &gt; x0)</span><strong>{result.probabilities.rightTail}</strong></div>
                <div className="kpi"><span>P(X ≤ x0)</span><strong>{result.probabilities.leftTail}</strong></div>
              </div>

              <div className="card">
                <h3>Gráfica</h3>
                <div className="tabs">
                  <button className={vista === "pdf" ? "on" : ""} onClick={() => setVista("pdf")}>
                    Densidad f(x)
                  </button>
                  <button className={vista === "cdf" ? "on" : ""} onClick={() => setVista("cdf")}>
                    Acumulada F(x)
                  </button>
                </div>

                <div style={{ width: "100%", height: 340 }}>
                  <ResponsiveContainer>
                    <AreaChart data={datos} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="x" type="number" domain={[0, "dataMax"]} tickFormatter={(v) => Number(v).toFixed(1)} />
                      <YAxis />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey={vista === "pdf" ? "pdf" : "cdf"}
                        name={vista === "pdf" ? "f(x)" : "F(x)"}
                        stroke="#6366f1" fill="#c7d2fe" fillOpacity={0.4} dot={false}
                      />
                      {vista === "pdf" && (
                        <Area
                          type="monotone" dataKey="cola" name="P(X > x0)"
                          stroke="none" fill="#f97316" fillOpacity={0.55} dot={false}
                          connectNulls={false}
                        />
                      )}
                      <ReferenceLine
                        x={result.x0} stroke="#ea580c" strokeDasharray="5 4"
                        label={{ value: `x0 = ${result.x0}`, position: "top", fill: "#ea580c" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {vista === "pdf" && (
                  <p style={{ fontSize: 13, color: "#64748b", margin: "8px 0 0" }}>
                    El área naranja es P(X &gt; x0) = {result.probabilities.rightTail}.
                  </p>
                )}
              </div>

              <div className="card">
                <h3>Momentos respecto al origen</h3>
                <div className="momentos">
                  {["m1", "m2", "m3", "m4"].map((m) => (
                    <div className="mom" key={m}>
                      <span>{m} = E[X<sup>{m[1]}</sup>]</span>
                      <strong>{result.moments[m]}</strong>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 13, color: "#64748b", margin: "12px 0 0" }}>
                  Media = {result.stats.mean} · Varianza = {result.stats.variance} ·
                  Desv. estándar = {result.stats.stdDev}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}