import { useState } from 'react';
import { reportesAPI } from '../../services/api';

const hoy = () => new Date().toISOString().slice(0, 10);
const inicioMes = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export default function ComisionesTecnicosTab() {
  const [fechaInicio, setFechaInicio] = useState(inicioMes());
  const [fechaFin, setFechaFin] = useState(hoy());
  const [porcentaje, setPorcentaje] = useState(30);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const calcular = async () => {
    setLoading(true);
    try {
      const r = await reportesAPI.comisionesTecnicos(fechaInicio, fechaFin, porcentaje);
      setData(r.data || []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-end">
        <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
        <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
        <input type="number" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm w-24" />
        <button onClick={calcular} disabled={loading} className="bg-blue-600 hover:bg-blue-500 rounded px-3 py-1 text-sm">{loading ? 'Calculando...' : 'Calcular Comisiones'}</button>
      </div>
      {data.map((t) => (
        <div key={t.tecnico} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="font-bold text-emerald-400">{t.tecnico}</div>
          <div className="text-sm">Órdenes: {t.cantidadOrdenesCompletadas} | Mano de obra: ${Number(t.totalManoObraGenerada).toFixed(2)} | Comisión: ${Number(t.comisionAPagarUsd).toFixed(2)}</div>
          <table className="w-full text-xs mt-2">
            <thead><tr><th>Orden</th><th>Cliente</th><th>Equipo</th><th>Mano obra</th><th>Comisión</th></tr></thead>
            <tbody>
              {(t.detalleOrdenes || []).map((d) => (
                <tr key={d.numeroOrden} className="border-t border-slate-800">
                  <td>#{d.numeroOrden}</td><td>{d.cliente}</td><td>{d.equipo}</td>
                  <td>${Number(d.manoObraUsd).toFixed(2)}</td><td>${Number(d.comisionOrdenUsd).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}