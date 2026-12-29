import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { tesoreriaAPI } from '../../services/api';

export default function CobrosPagosPage() {
  const { theme } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [tipo, setTipo] = useState('TODOS');
  const [estado, setEstado] = useState('TODOS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    tipo: 'COBRO', medio: 'Efectivo', tercero: '', terceroRuc: '',
    documento: '', referencia: '', valor: '',
  });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await tesoreriaAPI.listar(
          buscar, tipo === 'TODOS' ? undefined : tipo, estado === 'TODOS' ? undefined : estado,
          desde || undefined, hasta || undefined);
        setItems(res.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [buscar, tipo, estado, desde, hasta]);

  const fmt = (v) => (Number(v || 0)).toFixed(2);

  const handleRegistrar = async (e) => {
    e.preventDefault();
    setError(null);
    const payload = {
      tipo: form.tipo,
      medio: form.medio,
      tercero: form.tercero,
      terceroRuc: form.terceroRuc,
      documento: form.documento,
      referencia: form.referencia,
      valor: form.valor,
    };
    try {
      await tesoreriaAPI.registrar(payload);
      setSaved(true);
      setFormOpen(false);
      setForm({ tipo: 'COBRO', medio: 'Efectivo', tercero: '', terceroRuc: '', documento: '', referencia: '', valor: '' });
      const res = await tesoreriaAPI.listar(buscar, tipo === 'TODOS' ? undefined : tipo, estado === 'TODOS' ? undefined : estado, desde || undefined, hasta || undefined);
      setItems(res.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error registrando movimiento');
    }
  };

  const handleAnular = async (id) => {
    if (!window.confirm('¿Anular este movimiento de tesorería? (se reversará contablemente)')) return;
    try {
      await tesoreriaAPI.anular(id);
      const res = await tesoreriaAPI.listar(buscar, tipo === 'TODOS' ? undefined : tipo, estado === 'TODOS' ? undefined : estado, desde || undefined, hasta || undefined);
      setItems(res.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error anulando movimiento');
    }
  };

  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return items.filter(i => {
      if (q && !(String(i.numeroMovimiento || '').toLowerCase().includes(q)
        || String(i.tercero || '').toLowerCase().includes(q)
        || String(i.documento || '').toLowerCase().includes(q)
        || String(i.referencia || '').toLowerCase().includes(q))) return false;
      if (tipo !== 'TODOS' && i.tipo !== tipo) return false;
      if (estado !== 'TODOS' && i.estado !== estado) return false;
      if (desde && (!i.fecha || i.fecha.slice(0, 10) < desde)) return false;
      if (hasta && (!i.fecha || i.fecha.slice(0, 10) > hasta)) return false;
      return true;
    });
  }, [items, buscar, tipo, estado, desde, hasta]);

  const tipoLabel = (t) => t === 'COBRO' ? 'Cobro' : 'Pago';
  const estadoBadge = (e) => {
    const base = 'px-2 py-0.5 rounded text-[10px] font-bold';
    return e === 'ACTIVO'
      ? `${base} bg-emerald-500/10 text-emerald-400 border border-emerald-500/20`
      : `${base} bg-rose-500/10 text-rose-400 border border-rose-500/20`;
  };

  const totales = filtrados.reduce((acc, i) => {
    const v = Number(i.valor || 0);
    if (i.tipo === 'COBRO') acc.cobros += v; else acc.pagos += v;
    return acc;
  }, { cobros: 0, pagos: 0 });

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">TESORERÍA</span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Cobros y Pagos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Movimientos de caja y banco, contabilizados automáticamente con partida doble.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setFormOpen(true); setError(null); setSaved(false); }}
            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">
            + Nuevo movimiento
          </button>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">
          Movimiento registrado y contabilizado.
        </div>
      )}
      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
        <div className="md:col-span-4">
          <label className="block text-xs text-slate-400 mb-1">Buscar N.º movimiento, tercero o documento</label>
          <input value={buscar} onChange={e => setBuscar(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Tipo</label>
          <select value={tipo} onChange={e => setTipo(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            <option value="TODOS">Todos</option>
            <option value="COBRO">Cobro</option>
            <option value="PAGO">Pago</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Estado</label>
          <select value={estado} onChange={e => setEstado(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            <option value="TODOS">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="ANULADO">Anulado</option>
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
          <button onClick={() => { setBuscar(''); setTipo('TODOS'); setEstado('TODOS'); setDesde(''); setHasta(''); }} className="w-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded px-3 py-1.5 text-sm hover:bg-slate-300 dark:hover:bg-slate-700">Limpiar filtros</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Cobros</div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">${fmt(totales.cobros)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Pagos</div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">${fmt(totales.pagos)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saldo Neto</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">${fmt(totales.cobros - totales.pagos)}</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">N.º MOVIMIENTO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">FECHA</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">TIPO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">MEDIO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">TERCERO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs">DOCUMENTO</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">VALOR</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">ESTADO</th>
              <th className="px-2 py-2 text-slate-400 font-medium text-xs"></th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((i) => (
              <tr key={i.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{i.numeroMovimiento}</td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-center text-xs">{i.fecha ? i.fecha.slice(0,16).replace('T',' ') : '—'}</td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${i.tipo === 'COBRO' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {i.tipo === 'COBRO' ? '+' : '–'} {tipoLabel(i.tipo)}
                  </span>
                </td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs capitalize">{i.medio || '—'}</td>
                <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{i.tercero || '—'}</td>
                <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{i.documento || '—'}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(i.valor)}</td>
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
              <tr><td colSpan={9} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron movimientos de tesorería.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Nuevo movimiento de tesorería</h2>
              <button onClick={() => setFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">&times;</button>
            </div>
            <form onSubmit={handleRegistrar} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipo</label>
                  <select value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
                    <option value="COBRO">Cobro</option>
                    <option value="PAGO">Pago</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Medio</label>
                  <select value={form.medio} onChange={e => setForm({...form, medio: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
                    <option value="Efectivo">Efectivo</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tercero (cliente/proveedor)</label>
                  <input value={form.tercero} onChange={e => setForm({...form, tercero: e.target.value})} placeholder="Nombre" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">RUC</label>
                  <input value={form.terceroRuc} onChange={e => setForm({...form, terceroRuc: e.target.value})} placeholder="RUC" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Documento / Factura</label>
                  <input value={form.documento} onChange={e => setForm({...form, documento: e.target.value})} placeholder="Nº factura o referencia" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Referencia (opcional)</label>
                  <input value={form.referencia} onChange={e => setForm({...form, referencia: e.target.value})} placeholder="Nº cheque, operación…" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Valor</label>
                  <input value={form.valor} onChange={e => setForm({...form, valor: e.target.value})} type="number" step="0.01" min="0" placeholder="0.00" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" required />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">Registrar movimiento</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
