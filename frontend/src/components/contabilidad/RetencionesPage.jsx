import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { retencionesAPI } from '../../services/api';

const ESTADO_OPTIONS = ['TODOS', 'ACTIVO', 'ANULADO'];
const TIPO_OPTIONS = ['TODOS', 'EMITIDA_COMPRA', 'RECIBIDA_VENTA'];

const TIPO_TABS = [
  { value: 'TODOS', label: 'Todas' },
  { value: 'EMITIDA_COMPRA', label: 'Emitidas (Compras)' },
  { value: 'RECIBIDA_VENTA', label: 'Recibidas (Ventas)' },
];

const tipoLabel = (t) => {
  if (t === 'EMITIDA_COMPRA') return 'Emitida (compra)';
  if (t === 'RECIBIDA_VENTA') return 'Recibida (venta)';
  return t === 'TODOS' ? 'Todas' : t;
};

export default function RetencionesPage() {
  const { theme } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [estado, setEstado] = useState('TODOS');
  const [tipo, setTipo] = useState('TODOS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    tipo: 'EMITIDA_COMPRA', terceroNombre: '', terceroRuc: '', documentoSustento: '',
    baseImponibleRenta: '', porcentajeRenta: '', valorRentaRetenida: '',
    baseImponibleIva: '', porcentajeIva: '', valorIvaRetenido: '', totalRetenido: '',
  });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await retencionesAPI.listar(
          buscar, estado === 'TODOS' ? undefined : estado, tipo === 'TODOS' ? undefined : tipo,
          desde || undefined, hasta || undefined);
        setItems(res.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [buscar, estado, tipo, desde, hasta]);

  const fmt = (v) => (Number(v || 0)).toFixed(2);

  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return items.filter(i => {
      if (q && !(String(i.numeroRetencion || '').toLowerCase().includes(q)
        || String(i.terceroNombre || '').toLowerCase().includes(q)
        || String(i.documentoSustento || '').toLowerCase().includes(q))) return false;
      if (estado !== 'TODOS' && i.estado !== estado) return false;
      if (tipo !== 'TODOS' && i.tipo !== tipo) return false;
      if (desde && (!i.fechaEmision || i.fechaEmision.slice(0, 10) < desde)) return false;
      if (hasta && (!i.fechaEmision || i.fechaEmision.slice(0, 10) > hasta)) return false;
      return true;
    });
  }, [items, buscar, estado, tipo, desde, hasta]);

  const totales = useMemo(() => ({
    activos: filtrados.filter(i => i.estado === 'ACTIVO').length,
    renta: filtrados.reduce((s, i) => s + Number(i.valorRentaRetenida || 0), 0),
    iva: filtrados.reduce((s, i) => s + Number(i.valorIvaRetenido || 0), 0),
    total: filtrados.reduce((s, i) => s + Number(i.totalRetenido || 0), 0),
  }), [filtrados]);

  const limpiarFiltros = () => {
    setBuscar('');
    setEstado('TODOS');
    setTipo('TODOS');
    setDesde('');
    setHasta('');
  };

  const handleRegistrar = async (e) => {
    e.preventDefault();
    setError(null);
    const payload = {
      tipo: form.tipo,
      terceroNombre: form.terceroNombre,
      terceroRuc: form.terceroRuc,
      documentoSustento: form.documentoSustento,
      baseImponibleRenta: form.baseImponibleRenta || '0',
      porcentajeRenta: form.porcentajeRenta,
      valorRentaRetenida: form.valorRentaRetenida || '0',
      baseImponibleIva: form.baseImponibleIva || '0',
      porcentajeIva: form.porcentajeIva,
      valorIvaRetenido: form.valorIvaRetenido || '0',
      totalRetenido: form.totalRetenido || '0',
    };
    try {
      const res = await retencionesAPI.registrar(payload);
      setSaved(true);
      setFormOpen(false);
      setForm({ tipo: 'EMITIDA_COMPRA', terceroNombre: '', terceroRuc: '', documentoSustento: '',
        baseImponibleRenta: '', porcentajeRenta: '', valorRentaRetenida: '',
        baseImponibleIva: '', porcentajeIva: '', valorIvaRetenido: '', totalRetenido: '' });
      const res2 = await retencionesAPI.listar(buscar, estado === 'TODOS' ? undefined : estado, tipo === 'TODOS' ? undefined : tipo, desde || undefined, hasta || undefined);
      setItems(res2.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error registrando retención');
    }
  };

  const handleAnular = async (id) => {
    if (!window.confirm('¿Anular esta retención de comprobante?')) return;
    try {
      await retencionesAPI.anular(id);
      const res = await retencionesAPI.listar(buscar, estado === 'TODOS' ? undefined : estado, tipo === 'TODOS' ? undefined : tipo, desde || undefined, hasta || undefined);
      setItems(res.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error anulando retención');
    }
  };

  const estadoBadge = (e) => {
    const base = 'px-2 py-0.5 rounded text-[10px] font-bold';
    return e === 'ACTIVO'
      ? `${base} bg-emerald-500/10 text-emerald-400 border border-emerald-500/20`
      : `${base} bg-rose-500/10 text-rose-400 border border-rose-500/20`;
  };

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 w-fit">
              TRIBUTACIÓN SRI · COMPROBANTES DE RETENCIÓN
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Comprobantes de Retención</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Retenciones en la fuente de Impuesto a la Renta e IVA vinculadas a facturas de compra y venta para declaración SRI y ATS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/escaner-factura"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <span>🛒</span> Ir a compras
            </Link>
            <button onClick={() => { setFormOpen(true); setError(null); setSaved(false); }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2">
              <span>+</span> Registrar retención
            </button>
          </div>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">
          Comprobante de retención registrado y contabilizado.
        </div>
      )}
      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">COMPROBANTES ACTIVOS</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{totales.activos}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Activas en el filtro actual</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL RENTA RETENIDA</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">${fmt(totales.renta)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Retención en la fuente de Renta</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL IVA RETENIDO</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">${fmt(totales.iva)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Retención de IVA</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL GENERAL RETENIDO</p>
          <p className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">${fmt(totales.total)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Suma total retenida</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {TIPO_TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTipo(t.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
              tipo === t.value
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-2 mb-4">
        <div className="lg:flex-1 lg:min-w-[240px]">
          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Buscar N.º retención, proveedor o documento</label>
          <input value={buscar} onChange={e => setBuscar(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="lg:w-44 min-w-0">
          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Estado</label>
          <select value={estado} onChange={e => setEstado(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            {ESTADO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="lg:w-52 min-w-0">
          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tipo</label>
          <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            {TIPO_OPTIONS.map(o => <option key={o} value={o}>{tipoLabel(o)}</option>)}
          </select>
        </div>
        <div className="lg:w-40 min-w-0">
          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Desde</label>
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="lg:w-40 min-w-0">
          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Hasta</label>
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <button onClick={limpiarFiltros} className="lg:self-end px-4 py-1.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 text-sm whitespace-nowrap">
          Limpiar filtros
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[1000px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">N.º RETENCIÓN</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">FECHA</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">PROVEEDOR</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">DOCUMENTO DE SUSTENTO</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">RENTA RETENIDA</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">IVA RETENIDO</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">TOTAL</th>
                <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">ESTADO</th>
                <th className="px-2 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((i) => (
                <tr key={i.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{i.numeroRetencion}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-center text-xs whitespace-nowrap">{i.fechaEmision ? i.fechaEmision.slice(0,16).replace('T',' ') : '—'}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{i.terceroNombre || '—'}</td>
                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{i.documentoSustento || '—'}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(i.valorRentaRetenida)}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(i.valorIvaRetenido)}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">${fmt(i.totalRetenido)}</td>
                  <td className="px-3 py-2 text-center">{i.estado ? <span className={estadoBadge(i.estado)}>{i.estado === 'ACTIVO' ? 'Activo' : 'Anulado'}</span> : <span className={estadoBadge('ACTIVO')}>Activo</span>}</td>
                  <td className="px-2 py-2 text-center">
                    {i.estado === 'ACTIVO' && (
                      <button onClick={() => handleAnular(i.id)} className="p-1 text-rose-500 hover:bg-rose-500/10 rounded" title="Anular">
                        🗑️
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr><td colSpan={9} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron comprobantes de retención.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtrados.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Totales:</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Renta ${fmt(filtrados.reduce((s,i)=>s+Number(i.valorRentaRetenida||0),0))}</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">IVA ${fmt(filtrados.reduce((s,i)=>s+Number(i.valorIvaRetenido||0),0))}</span>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">Total ${fmt(filtrados.reduce((s,i)=>s+Number(i.totalRetenido||0),0))}</span>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Registrar retención</h2>
              <button onClick={() => setFormOpen(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">&times;</button>
            </div>
            <form onSubmit={handleRegistrar} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
                    <option value="EMITIDA_COMPRA">Emitida (compra)</option>
                    <option value="RECIBIDA_VENTA">Recibida (venta)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tercero (proveedor/cliente)</label>
                  <input value={form.terceroNombre} onChange={e => setForm({...form, terceroNombre: e.target.value})} placeholder="Nombre" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">RUC</label>
                  <input value={form.terceroRuc} onChange={e => setForm({...form, terceroRuc: e.target.value})} placeholder="RUC" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Documento de sustento (N° factura)</label>
                  <input value={form.documentoSustento} onChange={e => setForm({...form, documentoSustento: e.target.value})} placeholder="001-001-000000001" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Base imponible renta</label>
                  <input value={form.baseImponibleRenta} onChange={e => setForm({...form, baseImponibleRenta: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">% Renta</label>
                  <input value={form.porcentajeRenta} onChange={e => setForm({...form, porcentajeRenta: e.target.value})} placeholder="1.75%" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Valor renta retenida</label>
                  <input value={form.valorRentaRetenida} onChange={e => setForm({...form, valorRentaRetenida: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Base imponible IVA</label>
                  <input value={form.baseImponibleIva} onChange={e => setForm({...form, baseImponibleIva: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">% IVA</label>
                  <input value={form.porcentajeIva} onChange={e => setForm({...form, porcentajeIva: e.target.value})} placeholder="30%" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Valor IVA retenido</label>
                  <input value={form.valorIvaRetenido} onChange={e => setForm({...form, valorIvaRetenido: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Total retenido</label>
                  <input value={form.totalRetenido} onChange={e => setForm({...form, totalRetenido: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={()=>setFormOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-slate-100 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">Registrar retención</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
