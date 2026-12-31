import { useState, useEffect, Fragment } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ClipboardCheck, Hammer, DollarSign, Users } from 'lucide-react';
import { reportesAPI } from '../../services/api';

const hoy = () => new Date().toISOString().slice(0, 10);
const inicioMes = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

const fmt = (v) => `$${Number(v || 0).toFixed(2)}`;

const iniciales = (nombre) => {
  const partes = String(nombre || 'Técnico').trim().split(/\s+/);
  if (partes.length === 0) return 'T';
  return partes.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
};

export default function ComisionesTecnicosTab() {
  const location = useLocation();
  const esRutaComisiones = location.pathname === '/comisiones-tecnicos';
  const [fechaInicio, setFechaInicio] = useState(inicioMes());
  const [fechaFin, setFechaFin] = useState(hoy());
  const [porcentaje, setPorcentaje] = useState(30);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const calcular = async (ini = fechaInicio, fin = fechaFin, pct = porcentaje) => {
    setLoading(true);
    try {
      const r = await reportesAPI.comisionesTecnicos(ini, fin, pct);
      setData(r.data || []);
    } finally {
      setLoading(false);
    }
  };

  const esteMes = () => {
    const ini = inicioMes();
    const fin = hoy();
    setFechaInicio(ini);
    setFechaFin(fin);
    calcular(ini, fin, porcentaje);
  };

  useEffect(() => {
    calcular();
  }, []);

  const lista = Array.isArray(data) ? data : [];
  const totalOrdenes = lista.reduce((s, t) => s + Number(t.cantidadOrdenesCompletadas || 0), 0);
  const totalManoObra = lista.reduce((s, t) => s + Number(t.totalManoObraGenerada || 0), 0);
  const totalComisiones = lista.reduce((s, t) => s + Number(t.comisionAPagarUsd || 0), 0);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        {esRutaComisiones && (
          <div className="mb-5">
            <span className="inline-flex items-center rounded-full border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300">
              OPERACIÓN Y TALLER · RENDIMIENTO
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">Comisiones de Técnicos</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Liquidación de productividad y comisiones sobre mano de obra de órdenes entregadas.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Fecha Desde</label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Fecha Hasta</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">% Comisión Técnica</label>
            <input
              type="number"
              min="0"
              max="100"
              value={porcentaje}
              placeholder="30"
              onChange={(e) => setPorcentaje(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => calcular()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap"
            >
              🧮 Calcular Comisiones
            </button>
            <button
              type="button"
              onClick={esteMes}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Este mes
            </button>
          </div>
        </div>
        {loading && (
          <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">Calculando comisiones...</div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Órdencias Liquidadas</span>
            <ClipboardCheck className="h-4 w-4 shrink-0 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalOrdenes}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Reparaciones completadas en el rango</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Mano de Obra Generada</span>
            <Hammer className="h-4 w-4 shrink-0 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{fmt(totalManoObra)}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Suma total de mano de obra</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Comisiones a Pagar</span>
            <DollarSign className="h-4 w-4 shrink-0 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{fmt(totalComisiones)}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">A liquidar a los técnicos</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Técnicos Evaluados</span>
            <Users className="h-4 w-4 shrink-0 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{lista.length}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Con actividad en el período</div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Resultados por Técnico</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Órdenes terminadas o entregadas en el rango seleccionado.</p>
          </div>
          <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {lista.length} técnico{lista.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">Cargando resultados...</div>
        ) : lista.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-3xl">🔧</div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">Sin órdenes en el rango</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              No se encontraron órdenes terminadas o entregadas con técnico asignado entre {fechaInicio} y {fechaFin}.
            </p>
            <Link
              to="/ordenes"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              📋 Ver Órdenes de Servicio
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/40 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="px-4 py-3">Técnico</th>
                  <th className="px-4 py-3">Equipos Reparados</th>
                  <th className="px-4 py-3">Mano de Obra</th>
                  <th className="px-4 py-3">% Aplicado</th>
                  <th className="px-4 py-3 text-right">Comisión Ganada</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {lista.map((t, idx) => {
                  const ordenes = Array.isArray(t.detalleOrdenes) ? t.detalleOrdenes : [];
                  return (
                    <Fragment key={t.tecnico || idx}>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-bold text-white">
                              {iniciales(t.tecnico)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">{t.tecnico || 'Sin técnico'}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">Técnico</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                            🔧 {Number(t.cantidadOrdenesCompletadas || 0)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{fmt(t.totalManoObraGenerada)}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{Number(porcentaje) || 0}%</td>
                        <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">{fmt(t.comisionAPagarUsd)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                          >
                            🖨️ Imprimir / Exportar
                          </button>
                        </td>
                      </tr>
                      {ordenes.length > 0 && (
                        <tr className="bg-slate-50/60 dark:bg-slate-950/30">
                          <td colSpan={6} className="px-4 py-3">
                            <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                              <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                                Ver órdenes ({ordenes.length})
                              </summary>
                              <div className="mt-3 overflow-x-auto">
                                <table className="w-full min-w-[700px] text-xs">
                                  <thead>
                                    <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                      <th className="py-2 pr-3">Orden</th>
                                      <th className="py-2 pr-3">Fecha</th>
                                      <th className="py-2 pr-3">Cliente</th>
                                      <th className="py-2 pr-3">Equipo</th>
                                      <th className="py-2 pr-3 text-right">Mano de obra</th>
                                      <th className="py-2 text-right">Comisión</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {ordenes.map((d) => (
                                      <tr key={d.numeroOrden}>
                                        <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">#{d.numeroOrden}</td>
                                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{d.fechaEntrega || '—'}</td>
                                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{d.cliente || '—'}</td>
                                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{d.equipo || '—'}</td>
                                        <td className="py-2 pr-3 text-right text-slate-900 dark:text-slate-100">{fmt(d.manoObraUsd)}</td>
                                        <td className="py-2 text-right font-semibold text-emerald-600 dark:text-emerald-400">{fmt(d.comisionOrdenUsd)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </details>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}