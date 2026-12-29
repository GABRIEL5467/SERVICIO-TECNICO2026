import React, { useEffect, useState, useMemo } from 'react';
import { contabilidadAPI } from '../services/api';

const TIPO_OPTIONS = ['TODOS', 'ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'COSTO', 'GASTO'];

export default function PlanCuentasPage() {
  const [cuentas, setCuentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [tipo, setTipo] = useState('TODOS');
  const [crearOpen, setCrearOpen] = useState(false);
  const [nueva, setNueva] = useState({ codigo: '', nombre: '', tipo: '', naturaleza: '', esGrupo: false, esBase: false, activa: true });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await contabilidadAPI.listarPlanCuentas(buscar, tipo === 'TODOS' ? undefined : tipo);
        setCuentas(res.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [buscar, tipo]);

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return cuentas.filter(c => {
      if (q && !String(c.codigo || '').toLowerCase().includes(q) && !String(c.nombre || '').toLowerCase().includes(q)) return false;
      if (tipo !== 'TODOS' && String(c.tipo || '').toUpperCase() !== tipo) return false;
      return true;
    });
  }, [cuentas, buscar, tipo]);

  const handleCrear = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await contabilidadAPI.crearCuenta(nueva);
      setSaved(true);
      setCrearOpen(false);
      setNueva({ codigo: '', nombre: '', tipo: '', naturaleza: '', esGrupo: false, esBase: false, activa: true });
      await contabilidadAPI.listarPlanCuentas(buscar, tipo === 'TODOS' ? undefined : tipo).then(r => setCuentas(r.data || []));
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error creando cuenta');
    }
  };

  const naturalezaPorTipo = (t) => {
    const m = {
      ACTIVO: 'DEUDORA', PASIVO: 'ACREEDORA', PATRIMONIO: 'ACREEDORA',
      INGRESO: 'ACREEDORA', COSTO: 'DEUDORA', GASTO: 'DEUDORA',
    };
    return m[t] || '';
  };

  return (
    <div className="p-6 bg-slate-950 text-slate-100 min-h-screen pt-3 pb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold">Plan de Cuentas (NIIF Ecuador)</h1>
        <button
          onClick={() => { setCrearOpen(true); setSaved(false); setError(null); }}
          className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm flex items-center gap-2"
        >
          <span>+</span> Nueva cuenta
        </button>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
          Cuenta registrada. Los asientos se contabilizan automáticamente al emitir facturas.
        </div>
      )}

      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <input
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar código o nombre…"
          className="bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
        />
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
        >
          {TIPO_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <span className="text-xs text-slate-500 flex items-center">Cuentas: {filtradas.length}</span>
        {loading && <span className="text-xs text-blue-400">Cargando…</span>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-800/50">
              <th className="px-3 py-2 text-slate-400 font-medium">Código</th>
              <th className="px-3 py-2 text-slate-400 font-medium">Nombre</th>
              <th className="px-3 py-2 text-slate-400 font-medium">Tipo</th>
              <th className="px-3 py-2 text-slate-400 font-medium">Naturaleza</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-right">Saldo</th>
              <th className="px-3 py-2 text-slate-400 font-medium text-right">Movs.</th>
              <th className="px-3 py-2 text-slate-400 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map((c) => (
              <tr key={c.id} className="border-b border-slate-800 hover:bg-white/5 transition-colors">
                <td className="px-3 py-2 font-mono text-slate-200">{c.codigo}</td>
                <td className="px-3 py-2 text-slate-100">{c.nombre}</td>
                <td className="px-3 py-2 text-slate-400 capitalize">{c.tipo}</td>
                <td className="px-3 py-2 text-xs text-slate-400">{c.naturaleza || '—'}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-200">
                  {(Number(c.saldo || 0) >= 0 ? '+' : '')}${Number(c.saldo || 0).toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right text-slate-400">{c.movimientosCount}</td>
                <td className="px-3 py-2">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                    c.activa ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}>{c.activa ? 'Activa' : 'Inactiva'}</span>
                </td>
              </tr>
            ))}
            {filtradas.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-4 text-center text-slate-500">No se encontraron cuentas.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {crearOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setCrearOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-md mx-4 bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-4">Nueva cuenta contable</h2>
            <form onSubmit={handleCrear} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Código</label>
                  <input value={nueva.codigo} onChange={e=>setNueva({...nueva, codigo:e.target.value})} placeholder="1.1.1.01" className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipo</label>
                  <select value={nueva.tipo} onChange={e=>setNueva({...nueva, tipo:e.target.value, naturaleza:naturalezaPorTipo(e.target.value)})} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none" required>
                    <option value="">Seleccionar</option>
                    {TIPO_OPTIONS.filter(t=>t!=='TODOS').map(t=> <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nombre</label>
                <input value={nueva.nombre} onChange={e=>setNueva({...nueva, nombre:e.target.value})} placeholder="Ej. Caja" className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none" required />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Naturaleza</label>
                <input value={nueva.naturaleza} readOnly className="w-full bg-slate-800/50 border border-slate-700 rounded px-2 py-1.5 text-sm" />
              </div>
              <div className="flex items-center gap-2">
                <input id="grupo" type="checkbox" checked={nueva.esGrupo} onChange={e=>setNueva({...nueva, esGrupo:e.target.checked})} className="rounded bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500" />
                <label htmlFor="grupo" className="text-xs text-slate-300">Es grupo</label>
                <input id="base" type="checkbox" checked={nueva.esBase} onChange={e=>setNueva({...nueva, esBase:e.target.checked})} className="rounded bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500 ml-4" />
                <label htmlFor="base" className="text-xs text-slate-300">Es base</label>
                <input id="activa" type="checkbox" checked={nueva.activa} onChange={e=>setNueva({...nueva, activa:e.target.checked})} className="rounded bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500 ml-4" />
                <label htmlFor="activa" className="text-xs text-slate-300">Activa</label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={()=>setCrearOpen(false)} className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
