import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { periodosAPI } from '../../services/api';

const mesActual = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

export default function CierresPeriodoPage() {
  const { theme } = useTheme();
  const [periodos, setPeriodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [anio, setAnio] = useState(new Date().getFullYear().toString());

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
    if (!window.confirm(`¿Generar asiento de cierre anual ${anio}?`)) return;
    try {
      const res = await periodosAPI.cierreAnual(anio, { usuario: 'admin' });
      setSaved(`Asiento de cierre generado: ${res.data.numeroAsiento}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Error generando cierre anual');
    }
  };

  const fmt = (v) => v || '—';

  const periodosAnio = periodos.filter((p) => String(p.periodo || '').startsWith(`${anio}-`));
  const cerrados = periodosAnio.filter((p) => p.estado === 'CERRADO').length;
  const periodoActual = periodos.find((p) => p.periodo === mesActual);
  const estadoActual = periodoActual?.estado === 'CERRADO' ? 'Cerrado' : 'Abierto para asientos';

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 w-fit">
              CONTROL CONTABLE · AUDITORÍA NIIF
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Cierres de Período y Cierre Anual</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Bloqueo de períodos mensuales para evitar modificaciones retroactivas y generación de asiento de cierre del ejercicio.
            </p>
          </div>
          <div className="flex flex-nowrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Año</label>
              <input
                type="number"
                min={2000}
                max={2100}
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                className="w-24 px-3 py-2.5 text-center bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl font-mono text-slate-900 dark:text-slate-100 focus:border-emerald-500 outline-none"
              />
            </div>
            <button onClick={generarCierreAnual} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2">
              <span>🔒</span> Generar Asiento de Cierre Anual
            </button>
          </div>
        </div>
      </div>

      {saved && <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">{saved}</div>}
      {error && <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">PERÍODO ACTUAL EN OPERACIÓN</p>
          <p className="mt-1 text-lg font-bold font-mono text-slate-900 dark:text-white">{mesActual}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400">{estadoActual}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">PERÍODOS CERRADOS</p>
          <p className="mt-1 text-lg font-bold font-mono text-slate-900 dark:text-white">{cerrados}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Meses bloqueados en {anio}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">EJERCICIO FISCAL</p>
          <p className="mt-1 text-2xl font-bold font-mono text-slate-900 dark:text-white">{anio}</p>
          <Link to="/contabilidad/asientos" className="inline-flex items-center gap-1 mt-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline">
            📒 Ver Asientos
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Períodos del ejercicio {anio}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {periodosAnio.length} {periodosAnio.length === 1 ? 'período' : 'períodos'} · {cerrados} cerrado{cerrados === 1 ? '' : 's'}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[860px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">PERÍODO</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">ESTADO</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">FECHA CIERRE</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">RESPONSABLE</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">OBSERVACIÓN</th>
                <th className="px-2 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Cargando…</td></tr>
              ) : periodosAnio.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">No hay períodos para el año {anio}.</td></tr>
              ) : (
                periodosAnio.map((p) => (
                  <tr key={p.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{p.periodo}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        p.estado === 'CERRADO'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}>
                        {p.estado === 'CERRADO' ? '• Cerrado' : '• Abierto'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs whitespace-nowrap">{fmt(p.fechaCierre)}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{fmt(p.usuarioCierre)}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{fmt(p.observacion)}</td>
                    <td className="px-2 py-2 text-center">
                      {p.estado !== 'CERRADO' ? (
                        <button onClick={() => cerrarPeriodo(p.periodo)} className="px-2.5 py-1 text-xs rounded-lg border border-rose-300 dark:border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 whitespace-nowrap">
                          Cerrar período
                        </button>
                      ) : (
                        <button onClick={() => reabrirPeriodo(p.periodo)} className="px-2.5 py-1 text-xs rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 whitespace-nowrap">
                          Reabrir
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 p-4 rounded-xl border border-sky-500/20 bg-sky-500/5 dark:bg-sky-500/10 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <p className="font-bold mb-1">Nota de auditoría</p>
        <p>
          <b>Cierre mensual:</b> impide registrar o anular facturas, compras y asientos en meses cerrados. El bloqueo se valida al guardar cada movimiento y requiere que todos los asientos del período estén cuadrados.
        </p>
        <p className="mt-2">
          <b>Cierre anual:</b> salda las cuentas de Ingresos (4), Costos (5) y Gastos (6) contra Resultado del Ejercicio (3.3), generando un asiento de cierre del ejercicio.
        </p>
      </div>
    </div>
  );
}
