import React, { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { periodosAPI } from '../../services/api';

export default function CierresPeriodoPage() {
  const { theme } = useTheme();
  const [periodos, setPeriodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [cierreAnual, setCierreAnual] = useState(new Date().getFullYear().toString());

  useEffect(() => {
    cargarPeriodos();
  }, []);

  const cargarPeriodos = async () => {
    setLoading(true);
    try {
      const res = await periodosAPI.listar();
      setPeriodos(res.data || []);
    } catch (e) {
      setError('Error cargando períodos');
    } finally { setLoading(false); }
  };

  const cerrarPeriodo = async (periodo) => {
    if (!window.confirm(`¿Cerrar el período ${periodo}? Todos los asientos deben estar cuadrados.`)) return;
    try {
      await periodosAPI.cerrar(periodo, { usuario: 'admin', observacion: 'Cierre mensual' });
      setSaved(`Período ${periodo} cerrado exitosamente`);
      cargarPeriodos();
    } catch (err) {
      setError(err.response?.data?.error || 'Error cerrando período');
    }
  };

  const reabrirPeriodo = async (periodo) => {
    const obs = window.prompt('Motivo de reapertura:');
    if (!obs) return;
    try {
      await periodosAPI.reabrir(periodo, { observacion: obs });
      setSaved(`Período ${periodo} reabierto`);
      cargarPeriodos();
    } catch (err) {
      setError(err.response?.data?.error || 'Error reabriendo período');
    }
  };

  const generarCierreAnual = async () => {
    if (!window.confirm(`¿Generar asiento de cierre anual ${cierreAnual}?`)) return;
    try {
      const res = await periodosAPI.cierreAnual(cierreAnual, { usuario: 'admin' });
      setSaved(`Asiento de cierre generado: ${res.data.numeroAsiento}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Error generando cierre anual');
    }
  };

  const fmt = (v) => v || '—';

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">CONTROL CONTABLE</span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Cierres de período y cierre anual</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Bloqueo mensual de períodos y asiento de cierre del ejercicio.</p>
        </div>
        <div className="flex gap-2">
          <input type="number" value={cierreAnual} onChange={e => setCierreAnual(e.target.value)} className="w-24 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
          <button onClick={generarCierreAnual} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-sm dark:bg-emerald-600 dark:hover:bg-emerald-500">
            📊 Generar Asiento de Cierre Anual
          </button>
        </div>
      </div>

      {saved && <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">{saved}</div>}
      {error && <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">PERÍODO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">ESTADO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">FECHA CIERRE</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">RESPONSABLE</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">OBSERVACIÓN</th>
              <th className="px-2 py-2 text-slate-400 font-medium text-xs"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Cargando…</td></tr>
            ) : periodos.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">No hay períodos registrados.</td></tr>
            ) : (
              periodos.map(p => (
                <tr key={p.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5">
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 font-medium">{p.periodo}</td>
                  <td className="px-3 py-2 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.estado === 'CERRADO' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                      {p.estado === 'CERRADO' ? '🔒 Cerrado' : '• Abierto'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{fmt(p.fechaCierre)}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{fmt(p.usuarioCierre)}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{fmt(p.observacion)}</td>
                  <td className="px-2 py-2 text-center">
                    {p.estado !== 'CERRADO' ? (
                      <button onClick={() => cerrarPeriodo(p.periodo)} className="px-2 py-1 text-xs rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20">Cerrar período</button>
                    ) : (
                      <button onClick={() => reabrirPeriodo(p.periodo)} className="px-2 py-1 text-xs rounded bg-amber-500/10 text-amber-400 hover:bg-amber-500/20">Reabrir</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
