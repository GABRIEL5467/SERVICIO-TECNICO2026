import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { retencionesAPI } from '../../services/api';

const ESTADO_OPTIONS = ['TODOS', 'ACTIVO', 'ANULADO'];
const TIPO_OPTIONS = ['TODOS', 'EMITIDA_COMPRA', 'RECIBIDA_VENTA'];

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

  const tipoLabel = (t) => t === 'EMITIDA_COMPRA' ? 'Emitida (compra)' : 'Recibida (venta)';
  const estadoBadge = (e) => {
    const base = 'px-2 py-0.5 rounded text-[10px] font-bold';
    return e === 'ACTIVO'
      ? `${base} bg-emerald-500/10 text-emerald-400 border border-emerald-500/20`
      : `${base} bg-rose-500/10 text-rose-400 border border-rose-500/20`;
  };

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">COMPROBANTES DE RETENCIÓN</span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Comprobantes de retención</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Retenciones en la fuente de IVA y renta sobre compras y ventas, vinculadas a sus comprobantes de sustento.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.location.href = '/escaner-factura'} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 text-sm">
            🛒 Ir a compras
          </button>
          <button onClick={() => { setFormOpen(true); setError(null); setSaved(false); }}
            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">
            + Registrar retención
          </button>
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

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
        <div className="md:col-span-4">
          <label className="block text-xs text-slate-400 mb-1">Buscar N.º retención, proveedor o documento</label>
          <input value={buscar} onChange={e => setBuscar(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Estado</label>
          <select value={estado} onChange={e => setEstado(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            {ESTADO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Tipo</label>
          <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            {TIPO_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Desde</label>
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Hasta</label>
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="md:col-span-2 flex items-end">
          <button onClick={() => { setBuscar(''); setEstado('TODOS'); setTipo('TODOS'); setDesde(''); setHasta(''); }} className="w-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded px-3 py-1.5 text-sm hover:bg-slate-300 dark:hover:bg-slate-700">Limpiar filtros</button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">N.º RETENCIÓN</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">FECHA</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">PROVEEDOR</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">DOCUMENTO DE SUSTENTO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">RENTA RETENIDA</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">IVA RETENIDO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">TOTAL</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">ESTADO</th>
              <th className="px-2 py-2 text-slate-400 font-medium text-xs"></th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((i) => (
              <tr key={i.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{i.numeroRetencion}</td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-center text-xs">{i.fechaEmision ? i.fechaEmision.slice(0,16).replace('T',' ') : '—'}</td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{i.terceroNombre || '—'}</td>
                <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{i.documentoSustento || '—'}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(i.valorRentaRetenida)}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(i.valorIvaRetenido)}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300 font-bold">${fmt(i.totalRetenido)}</td>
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

      {filtrados.length > 0 && (
        <div className="mt-3 flex justify-end gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Totales:</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">Renta ${fmt(filtrados.reduce((s,i)=>s+Number(i.valorRentaRetenida||0),0))}</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300">IVA ${fmt(filtrados.reduce((s,i)=>s+Number(i.valorIvaRetenido||0),0))}</span>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-300 text-bold">Total ${fmt(filtrados.reduce((s,i)=>s+Number(i.totalRetenido||0),0))}</span>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Registrar retención</h2>
              <button onClick={() => setFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">&times;</button>
            </div>
            <form onSubmit={handleRegistrar} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
                    <option value="EMITIDA_COMPRA">Emitida (compra)</option>
                    <option value="RECIBIDA_VENTA">Recibida (venta)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tercero (proveedor/cliente)</label>
                  <input value={form.terceroNombre} onChange={e => setForm({...form, terceroNombre: e.target.value})} placeholder="Nombre" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">RUC</label>
                  <input value={form.terceroRuc} onChange={e => setForm({...form, terceroRuc: e.target.value})} placeholder="RUC" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Documento de sustento (N° factura)</label>
                  <input value={form.documentoSustento} onChange={e => setForm({...form, documentoSustento: e.target.value})} placeholder="001-001-000000001" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Base imponible renta</label>
                  <input value={form.baseImponibleRenta} onChange={e => setForm({...form, baseImponibleRenta: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">% Renta</label>
                  <input value={form.porcentajeRenta} onChange={e => setForm({...form, porcentajeRenta: e.target.value})} placeholder="1.75%" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Valor renta retenida</label>
                  <input value={form.valorRentaRetenida} onChange={e => setForm({...form, valorRentaRetenida: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Base imponible IVA</label>
                  <input value={form.baseImponibleIva} onChange={e => setForm({...form, baseImponibleIva: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">% IVA</label>
                  <input value={form.porcentajeIva} onChange={e => setForm({...form, porcentajeIva: e.target.value})} placeholder="30%" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Valor IVA retenido</label>
                  <input value={form.valorIvaRetenido} onChange={e => setForm({...form, valorIvaRetenido: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Total retenido</label>
                  <input value={form.totalRetenido} onChange={e => setForm({...form, totalRetenido: e.target.value})} placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">Registrar retención</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
