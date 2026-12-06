import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid,
} from "recharts";
import { getInfo, evaluate } from "./api";

const DISTRIBUCIONES = ["uniform", "normal", "exponential", "gamma"];

export default function App() {
  const [id, setId] = useState("gamma");
  const [info, setInfo] = useState(null);
  const [params, setParams] = useState({});
  const [x, setX] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  // 1. Cargar /info y armar el formulario
  useEffect(() => {
    setResult(null);
    setError("");
    getInfo(id)
      .then((data) => {
        setInfo(data);
        const defaults = {};
        data.parameters.forEach((p) => (defaults[p.key] = p.default));
        setParams(defaults);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  // 2. Enviar /evaluate
  const calcular = async () => {
    setError("");
    try {
      const payload = {
        parameters: Object.fromEntries(
          Object.entries(params).map(([k, v]) => [k, Number(v)])
        ),
      };
      if (x !== "") payload.x = Number(x);
      const data = await evaluate(id, payload);
      setResult(data);
    } catch (e) {
      setError(e.message);
      setResult(null);
    }
  };

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Calculadora de Distribuciones</h1>

      <select value={id} onChange={(e) => setId(e.target.value)}>
        {DISTRIBUCIONES.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      {info && (
        <div style={{ marginTop: 16 }}>
          <h3>{info.name}</h3>
          {info.parameters.map((p) => (
            <div key={p.key}>
              <label>{p.label}: </label>
              <input
                type="number"
                value={params[p.key] ?? ""}
                onChange={(e) =>
                  setParams({ ...params, [p.key]: e.target.value })
                }
              />
            </div>
          ))}
          <div>
            <label>x (opcional): </label>
            <input
              type="number"
              value={x}
              onChange={(e) => setX(e.target.value)}
            />
          </div>
          <button onClick={calcular}>Calcular</button>
        </div>
      )}

      {error && <p style={{ color: "red" }}>{error}</p>}

      {result && (
        <div style={{ marginTop: 24 }}>
          {result.point && (
            <p>
              f({result.point.x}) = {result.point.pdf} | F({result.point.x}) ={" "}
              {result.point.cdf}
            </p>
          )}
          <p>
            Media: {result.stats.mean} | Varianza: {result.stats.variance} |
            Desv. estándar: {result.stats.stdDev}
          </p>

          <LineChart width={700} height={350} data={result.series}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="x" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="pdf" stroke="#8884d8" dot={false} />
            <Line type="monotone" dataKey="cdf" stroke="#82ca9d" dot={false} />
          </LineChart>
        </div>
      )}
    </div>
  );
}