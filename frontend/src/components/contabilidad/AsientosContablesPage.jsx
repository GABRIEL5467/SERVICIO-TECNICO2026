import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { contabilidadAPI } from '../../services/api';

const ORIGEN_OPTIONS = ['TODOS', 'FACTURA', 'COMPRA', 'RETENCION', 'TESORERIA', 'NOMINA', 'MANUAL'];
const ORIGEN_API = { RETENCION: 'RETENCION_COMPRA' };

const origenApi = (o) => (o === 'TODOS' ? undefined : (ORIGEN_API[o] || o));

const ORIGEN_INFO = {
  COMPRA: { label: 'COMPRA', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' },
  FACTURA: { label: 'FACTURA', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  RETENCION_COMPRA: { label: 'RETENCIÓN', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  TESORERIA: { label: 'TESORERÍA', cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' },
  NOMINA: { label: 'NÓMINA', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' },
  MANUAL: { label: 'MANUAL', cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20' },
  NOTA_CREDITO: { label: 'NOTA CRÉDITO', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
};

const origenInfo = (t) => ORIGEN_INFO[t] || { label: String(t || '—').replace(/_/g, ' ').toUpperCase(), cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20' };

export default function AsientosContablesPage() {
  const { theme } = useTheme();
  const [asientos, setAsientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [origen, setOrigen] = useState('TODOS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [showCuentas, setShowCuentas] = useState(false);
  const [manual, setManual] = useState({ glosa: '', fecha: '', detalles: [{ cuentaId: '', cuentaCodigo: '', cuentaNombre: '', debe: '', haber: '', detalle: '' }] });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState(new Set());
  const [expandedDetalles, setExpandedDetalles] = useState({});
  const [loadingDetalle, setLoadingDetalle] = useState(new Set());
  const [cuentas, setCuentas] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [aRes, cRes] = await Promise.all([
          contabilidadAPI.listarAsientos(buscar, origenApi(origen), desde || undefined, hasta || undefined),
          contabilidadAPI.listarPlanCuentas(undefined, undefined),
        ]);
        setAsientos(aRes.data || []);
        setCuentas(cRes.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [buscar, origen, desde, hasta]);

  const fmtMoneda = (v) => (Number(v || 0)).toFixed(2);

  const totalDebe = useMemo(() => asientos.reduce((s, a) => s + Number(a.totalDebe || 0), 0), [asientos]);
  const totalHaber = useMemo(() => asientos.reduce((s, a) => s + Number(a.totalHaber || 0), 0), [asientos]);
  const diferencia = totalDebe - totalHaber;
  const cuadrado = Math.abs(diferencia) < 0.01;

  const handleCrearManual = async (e) => {
    e.preventDefault();
    setError(null);
    const payload = {
      glosa: manual.glosa,
      fecha: manual.fecha,
      origenTipo: 'MANUAL',
      detalles: manual.detalles.filter(d => d.cuentaId && (d.debe || d.haber)).map(d => ({
        cuentaId: Number(d.cuentaId),
        debe: d.debe || '0',
        haber: d.haber || '0',
        detalle: d.detalle || '',
      })),
    };
    try {
      const res = await contabilidadAPI.crearAsientoManual(payload);
      setSaved(true);
      setManualOpen(false);
      setManual({ glosa: '', fecha: '', detalles: [{ cuentaId: '', cuentaCodigo: '', cuentaNombre: '', debe: '', haber: '', detalle: '' }] });
      const res2 = await contabilidadAPI.listarAsientos(buscar, origenApi(origen), desde || undefined, hasta || undefined);
      setAsientos(res2.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error creando asiento');
    }
  };

  const toggleRow = async (a) => {
    const id = a.id;
    const next = new Set(expanded);
    if (next.has(id)) {
      next.delete(id);
      setExpanded(next);
      return;
    }
    next.add(id);
    setExpanded(next);
    // If detalles not already present, fetch from backend
    if (!a.detalles || a.detalles.length === 0) {
      if (expandedDetalles[id]) return;
      setLoadingDetalle((prev) => new Set(prev).add(id));
      try {
        const res = await contabilidadAPI.obtenerAsiento(id);
        const dets = res.data?.detalles || [];
        setExpandedDetalles((prev) => ({ ...prev, [id]: dets }));
      } catch (e) {
        console.error(e);
        setExpandedDetalles((prev) => ({ ...prev, [id]: [] }));
      } finally {
        setLoadingDetalle((prev) => {
          const s = new Set(prev);
          s.delete(id);
          return s;
        });
      }
    }
  };

  const handleDetalleChange = (i, field, value) => {
    setManual({
      ...manual,
      detalles: manual.detalles.map((x, j) => (j === i ? { ...x, [field]: value } : x)),
    });
  };

  const handleRemoveDetalle = (i) => {
    setManual({
      ...manual,
      detalles: manual.detalles.filter((_, j) => j !== i),
    });
  };

  const handleAddDetalle = () => {
    setManual({
      ...manual,
      detalles: [...manual.detalles, { cuentaId: '', cuentaCodigo: '', cuentaNombre: '', debe: '', haber: '', detalle: '' }],
    });
  };

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-600/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 w-fit">
              CONTABILIDAD NIIF · LIBRO DIARIO
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Asientos Contables</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Libro diario con todos los movimientos generados por facturas, compras, retenciones, cobros, pagos y nómina.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowCuentas(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <span>📚</span> Plan de Cuentas
            </button>
            <button
              onClick={() => setManualOpen(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2"
            >
              <span>+</span> Nuevo asiento manual
            </button>
          </div>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">
          Asiento manual registrado. La partida doble quedó cuadrada.
        </div>
      )}
      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">ASIENTOS REGISTRADOS</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{asientos.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Activos en el filtro actual</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL DEBE</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">${fmtMoneda(totalDebe)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Suma del Debe en el filtro</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL HABER</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">${fmtMoneda(totalHaber)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Suma del Haber en el filtro</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">ESTADO DE PARTIDA DOBLE</p>
          {cuadrado ? (
            <p className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400">✅ Cuadrado (${fmtMoneda(diferencia)})</p>
          ) : (
            <p className="mt-1 text-base font-bold text-rose-600 dark:text-rose-400">⚠ Descuadre ${fmtMoneda(Math.abs(diferencia))}</p>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400">Diferencia Debe − Haber</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {ORIGEN_OPTIONS.map((o) => (
          <button
            key={o}
            onClick={() => setOrigen(o)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide border transition-colors whitespace-nowrap ${
              origen === o
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {o === 'TODOS' ? 'TODOS' : o === 'RETENCION' ? 'RETENCION' : o === 'TESORERIA' ? 'TESORERIA' : o === 'NOMINA' ? 'NOMINA' : o}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
        <input
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar asiento, glosa…"
          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
        />
        <select
          value={origen}
          onChange={(e) => setOrigen(e.target.value)}
          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
        >
          {ORIGEN_OPTIONS.map(o => <option key={o} value={o}>{o === 'TODOS' ? 'TODOS' : o === 'RETENCION' ? 'RETENCION' : o === 'TESORERIA' ? 'TESORERIA' : o === 'NOMINA' ? 'NOMINA' : o}</option>)}
        </select>
        <input type="date" value={desde} onChange={e=>setDesde(e.target.value)} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        <input type="date" value={hasta} onChange={e=>setHasta(e.target.value)} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[860px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">Número</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">Fecha</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">Glosa</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">Origen</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">Debe</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">Haber</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">Estado</th>
                <th className="px-2 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs"></th>
              </tr>
            </thead>
            <tbody>
              {asientos.map((a) => {
                const isOpen = expanded.has(a.id);
                const dets = expandedDetalles[a.id] || a.detalles || [];
                const isLoadingDet = loadingDetalle.has(a.id);
                const orig = origenInfo(a.origenTipo);
                return (
                  <React.Fragment key={a.id}>
                    <tr className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                      <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{a.numeroAsiento}</td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">{a.fecha ? a.fecha.slice(0,16).replace('T',' ') : '—'}</td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{a.glosa || '—'}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${orig.cls}`}>{orig.label}</span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{fmtMoneda(a.totalDebe)}</td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{fmtMoneda(a.totalHaber)}</td>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-100">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Activo</span>
                      </td>
                      <td className="px-2 py-2 text-slate-800 dark:text-slate-100">
                        <button onClick={() => toggleRow(a)} className="p-1 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400">
                          {isOpen ? <span className="w-4 h-4 inline-block text-center">▼</span> : <span className="w-4 h-4 inline-block text-center">▶</span>}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
                        <td colSpan={8} className="px-4 py-3">
                          {isLoadingDet ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">Cargando detalles…</p>
                          ) : (
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700">
                                  <th className="px-2 py-1.5 text-left text-slate-600 dark:text-slate-400 font-medium">Código</th>
                                  <th className="px-2 py-1.5 text-left text-slate-600 dark:text-slate-400 font-medium">Cuenta Contable</th>
                                  <th className="px-2 py-1.5 text-right text-slate-600 dark:text-slate-400 font-medium">Debe</th>
                                  <th className="px-2 py-1.5 text-right text-slate-600 dark:text-slate-400 font-medium">Haber</th>
                                </tr>
                              </thead>
                              <tbody>
                                {dets.map((d, idx) => (
                                  <tr key={idx} className="border-b border-slate-100 dark:border-slate-700/50">
                                    <td className="px-2 py-1.5 font-mono text-slate-700 dark:text-slate-300">{d.cuentaCodigo || '—'}</td>
                                    <td className="px-2 py-1.5 text-slate-700 dark:text-slate-300">{d.cuentaNombre || '—'}</td>
                                    <td className="px-2 py-1.5 text-right font-mono text-slate-700 dark:text-slate-300">{fmtMoneda(d.debe)}</td>
                                    <td className="px-2 py-1.5 text-right font-mono text-slate-700 dark:text-slate-300">{fmtMoneda(d.haber)}</td>
                                  </tr>
                                ))}
                                {dets.length === 0 && (
                                  <tr><td colSpan={4} className="px-2 py-2 text-center text-slate-500 dark:text-slate-400">Sin detalles.</td></tr>
                                )}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {asientos.length === 0 && (
                <tr><td colSpan={8} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron asientos.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {asientos.length > 0 && (
        <div className="mt-3 flex justify-end gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Totales:</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Debe ${fmtMoneda(totalDebe)}</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Haber ${fmtMoneda(totalHaber)}</span>
        </div>
      )}

      {showCuentas && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setShowCuentas(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-2xl mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Plan de Cuentas</h2>
              <button onClick={()=>setShowCuentas(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">&times;</button>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="px-2 py-1.5 text-left text-slate-600 dark:text-slate-400 font-medium">Código</th>
                    <th className="px-2 py-1.5 text-left text-slate-600 dark:text-slate-400 font-medium">Cuenta Contable</th>
                  </tr>
                </thead>
                <tbody>
                  {cuentas.map((c) => (
                    <tr key={c.id} className="border-b border-slate-100 dark:border-slate-700/50">
                      <td className="px-2 py-1.5 font-mono text-slate-700 dark:text-slate-300">{c.codigo || '—'}</td>
                      <td className="px-2 py-1.5 text-slate-700 dark:text-slate-300">{c.nombre || '—'}</td>
                    </tr>
                  ))}
                  {cuentas.length === 0 && (
                    <tr><td colSpan={2} className="px-2 py-2 text-center text-slate-500 dark:text-slate-400">No hay cuentas disponibles.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {manualOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setManualOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-2xl mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Asiento contable manual</h2>
              <button onClick={()=>setManualOpen(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">&times;</button>
            </div>
            <form onSubmit={handleCrearManual} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Glosa</label>
                  <input value={manual.glosa} onChange={(e) => setManual({ ...manual, glosa: e.target.value })} placeholder="Descripción del asiento" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Fecha</label>
                  <input type="date" value={manual.fecha} onChange={(e) => setManual({ ...manual, fecha: e.target.value })} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-slate-50 dark:bg-slate-900/30">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Partidas (Debe / Haber)</h3>
                <div className="space-y-2">
                  {manual.detalles.map((d, i) => (
                    <div key={i} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
                      <select value={d.cuentaId} onChange={(e) => handleDetalleChange(i, 'cuentaId', e.target.value)} className="bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
                        <option value="">Cuenta…</option>
                        {cuentas.map(c => <option key={c.id} value={c.id}>{c.codigo} - {c.nombre}</option>)}
                      </select>
                      <input value={d.debe} onChange={(e) => handleDetalleChange(i, 'debe', e.target.value)} placeholder="0.00" className="bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                      <input value={d.haber} onChange={(e) => handleDetalleChange(i, 'haber', e.target.value)} placeholder="0.00" className="bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                      <input value={d.detalle} onChange={(e) => handleDetalleChange(i, 'detalle', e.target.value)} placeholder="Detalle" className="bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                      <button type="button" onClick={() => handleRemoveDetalle(i)} className="px-2 py-1.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20">−</button>
                    </div>
                  ))}
                  <button type="button" onClick={handleAddDetalle} className="w-fit px-2 py-1.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 text-sm">+ Agregar partida</button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={()=>setManualOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">Guardar asiento</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
