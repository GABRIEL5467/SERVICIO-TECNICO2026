import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { contabilidadAPI } from '../services/api';

const TIPO_OPTIONS = ['TODOS', 'ACTIVO', 'PASIVO', 'PATRIMONIO', 'INGRESO', 'COSTO', 'GASTO'];

const TIPO_INFO = {
  ACTIVO: { cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20' },
  PASIVO: { cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
  PATRIMONIO: { cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' },
  INGRESO: { cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  COSTO: { cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
  GASTO: { cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
};

const tipoInfo = (t) => TIPO_INFO[t] || { cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20' };

export default function PlanCuentasPage() {
  const [cuentas, setCuentas] = useState([]);
  const [todas, setTodas] = useState([]);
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

  useEffect(() => {
    (async () => {
      try {
        const res = await contabilidadAPI.listarPlanCuentas(undefined, undefined);
        setTodas(res.data || []);
      } catch (e) { console.error(e); }
    })();
  }, []);

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return cuentas.filter(c => {
      if (q && !String(c.codigo || '').toLowerCase().includes(q) && !String(c.nombre || '').toLowerCase().includes(q)) return false;
      if (tipo !== 'TODOS' && String(c.tipo || '').toUpperCase() !== tipo) return false;
      return true;
    });
  }, [cuentas, buscar, tipo]);

  const grupo = (c) => String(c.codigo || '').split('.')[0];

  const sumaGrupo = (prefijo) => todas
    .filter(c => String(c.codigo || '') === prefijo || String(c.codigo || '').startsWith(prefijo + '.'))
    .reduce((s, c) => s + Number(c.saldo || 0), 0);

  const totalActivo = sumaGrupo('1');
  const totalPasivo = sumaGrupo('2');
  const totalIngresos = sumaGrupo('4');
  const totalCostosGastos = todas
    .filter(c => grupo(c) === '5' || grupo(c) === '6')
    .reduce((s, c) => s + Number(c.saldo || 0), 0);

  const fmtSaldo = (v) => `${v < 0 ? '-' : ''}$${Math.abs(v).toFixed(2)}`;

  const handleCrear = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await contabilidadAPI.crearCuenta(nueva);
      setSaved(true);
      setCrearOpen(false);
      setNueva({ codigo: '', nombre: '', tipo: '', naturaleza: '', esGrupo: false, esBase: false, activa: true });
      const [r, r2] = await Promise.all([
        contabilidadAPI.listarPlanCuentas(buscar, tipo === 'TODOS' ? undefined : tipo),
        contabilidadAPI.listarPlanCuentas(undefined, undefined),
      ]);
      setCuentas(r.data || []);
      setTodas(r2.data || []);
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
    <div className="p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen pt-3 pb-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-600/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 w-fit">
              CONTABILIDAD NIIF · ESTRUCTURA PATRIMONIAL
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Plan de Cuentas (NIIF Ecuador)</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Catálogo jerárquico de cuentas de activo, pasivo, patrimonio, ingresos, costos y gastos con saldos en tiempo real.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/contabilidad/asientos"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <span>📒</span> Ver Asientos
            </Link>
            <button
              onClick={() => { setCrearOpen(true); setSaved(false); setError(null); }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2"
            >
              <span>+</span> Nueva cuenta
            </button>
          </div>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">
          Cuenta registrada. Los asientos se contabilizan automáticamente al emitir facturas.
        </div>
      )}

      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL ACTIVO (GRUPO 1)</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{fmtSaldo(totalActivo)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cuentas del grupo activo</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">TOTAL PASIVO (GRUPO 2)</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{fmtSaldo(totalPasivo)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cuentas del grupo pasivo</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">INGRESOS OPERACIONALES (GRUPO 4)</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{fmtSaldo(totalIngresos)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Acumulado de ingresos</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">COSTOS Y GASTOS (GRUPOS 5 Y 6)</p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 dark:text-white">{fmtSaldo(totalCostosGastos)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Suma de costos y gastos</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {TIPO_OPTIONS.map((t) => (
          <button
            key={t}
            onClick={() => setTipo(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide border transition-colors whitespace-nowrap ${
              tipo === t
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">Cuentas: {filtradas.length}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4">
        <input
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar código o nombre…"
          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
        />
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none"
        >
          {TIPO_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {loading && <span className="text-xs text-sky-600 dark:text-sky-400 flex items-center">Cargando…</span>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
        <table className="w-full text-left text-sm min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50">
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium">Código</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium">Nombre</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium">Tipo</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium">Naturaleza</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-right">Saldo</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-right">Movs.</th>
              <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map((c) => {
              const nivel = String(c.codigo || '').split('.').length;
              const esRaiz = nivel === 1;
              const padding = nivel === 1 ? 'pl-3' : nivel === 2 ? 'pl-4' : nivel === 3 ? 'pl-6' : 'pl-8';
              const indicador = nivel >= 4 ? <span className="mr-1 text-slate-400 dark:text-slate-500">└─</span> : null;
              const saldo = Number(c.saldo || 0);
              const saldoResaltado = saldo !== 0;
              return (
                <tr key={c.id} className={`border-b border-slate-200 dark:border-slate-800 transition-colors ${esRaiz ? 'bg-slate-50/70 dark:bg-slate-800/40' : 'hover:bg-white/5'}`}>
                  <td className={`px-3 py-2 font-mono text-slate-900 dark:text-white ${padding} ${esRaiz ? 'font-bold uppercase' : nivel === 2 ? 'font-semibold' : ''}`}>
                    {indicador}{c.codigo}
                  </td>
                  <td className={`px-3 py-2 text-slate-900 dark:text-white ${esRaiz ? 'font-bold uppercase' : nivel === 2 ? 'font-semibold' : ''}`}>{c.nombre}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${tipoInfo(c.tipo).cls}`}>{c.tipo}</span>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400">{c.naturaleza || '—'}</td>
                  <td className={`px-3 py-2 text-right font-mono ${saldoResaltado ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                    {fmtSaldo(saldo)}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{c.movimientosCount}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                      c.activa ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>{c.activa ? 'Activa' : 'Inactiva'}</span>
                  </td>
                </tr>
              );
            })}
            {filtradas.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron cuentas.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {crearOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setCrearOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-md mx-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Nueva cuenta contable</h2>
              <button onClick={()=>setCrearOpen(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">&times;</button>
            </div>
            <form onSubmit={handleCrear} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Código</label>
                  <input value={nueva.codigo} onChange={e=>setNueva({...nueva, codigo:e.target.value})} placeholder="1.1.1.01" className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tipo</label>
                  <select value={nueva.tipo} onChange={e=>setNueva({...nueva, tipo:e.target.value, naturaleza:naturalezaPorTipo(e.target.value)})} className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required>
                    <option value="">Seleccionar</option>
                    {TIPO_OPTIONS.filter(t=>t!=='TODOS').map(t=> <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Nombre</label>
                <input value={nueva.nombre} onChange={e=>setNueva({...nueva, nombre:e.target.value})} placeholder="Ej. Caja" className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Naturaleza</label>
                <input value={nueva.naturaleza} readOnly className="w-full bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input id="grupo" type="checkbox" checked={nueva.esGrupo} onChange={e=>setNueva({...nueva, esGrupo:e.target.checked})} className="rounded bg-slate-100 dark:bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500" />
                <label htmlFor="grupo" className="text-xs text-slate-600 dark:text-slate-300">Es grupo</label>
                <input id="base" type="checkbox" checked={nueva.esBase} onChange={e=>setNueva({...nueva, esBase:e.target.checked})} className="rounded bg-slate-100 dark:bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500 ml-4" />
                <label htmlFor="base" className="text-xs text-slate-600 dark:text-slate-300">Es base</label>
                <input id="activa" type="checkbox" checked={nueva.activa} onChange={e=>setNueva({...nueva, activa:e.target.checked})} className="rounded bg-slate-100 dark:bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500 ml-4" />
                <label htmlFor="activa" className="text-xs text-slate-600 dark:text-slate-300">Activa</label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={()=>setCrearOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-slate-100 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
