import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { tesoreriaAPI } from '../../services/api';

const fmtValor = (valor, firmado = false) => {
  const numero = Number(valor || 0);
  const texto = Math.abs(numero).toLocaleString('es-EC', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!firmado) return `$${texto}`;
  if (numero === 0) return '$0.00';
  return `${numero < 0 ? '-' : '+'}$${texto}`;
};

const fmtFecha = (fecha) => {
  if (!fecha) return '—';
  const fechaObjeto = new Date(fecha);
  if (Number.isNaN(fechaObjeto.getTime())) return fecha;
  return fechaObjeto.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const iniciales = (nombre) => {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  return partes.slice(-2).map((parte) => parte[0]).join('').toUpperCase();
};

const colorAvatar = (nombre) => {
  const texto = String(nombre || '').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < texto.length; i += 1) hash = (hash * 31 + texto.charCodeAt(i)) % 360;
  return `linear-gradient(135deg, hsl(${hash} 70% 45%), hsl(${(hash + 45) % 360} 70% 55%))`;
};

const claseInput = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

export default function CobrosPagosPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [tipo, setTipo] = useState('TODOS');
  const [estado, setEstado] = useState('TODOS');
  const [medio, setMedio] = useState('TODOS');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [anularId, setAnularId] = useState(null);
  const [anulando, setAnulando] = useState(false);
  const [form, setForm] = useState({
    tipo: 'COBRO',
    medio: 'Efectivo',
    tercero: '',
    terceroRuc: '',
    documento: '',
    referencia: '',
    valor: '',
  });
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tesoreriaAPI.listar(
        buscar.trim() || undefined,
        undefined,
        estado === 'TODOS' ? undefined : estado,
        desde || undefined,
        hasta || undefined,
        medio === 'TODOS' ? undefined : medio,
      );
      setItems(res.data || []);
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error
        ? e.response.data.error
        : 'No se pudieron cargar los movimientos de tesorería.');
    } finally {
      setLoading(false);
    }
  }, [buscar, estado, desde, hasta, medio]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!mensaje) return undefined;
    const timeout = setTimeout(() => setMensaje(''), 4000);
    return () => clearTimeout(timeout);
  }, [mensaje]);

  const baseFiltrados = useMemo(() => items.filter((item) => {
    const q = buscar.trim().toLowerCase();
    if (q) {
      const texto = [
        item.numeroMovimiento,
        item.tercero,
        item.documento,
        item.referencia,
        item.medio,
        item.origen,
      ].filter(Boolean).join(' ').toLowerCase();
      if (!texto.includes(q)) return false;
    }
    if (estado !== 'TODOS' && item.estado !== estado) return false;
    if (medio !== 'TODOS' && item.medio !== medio) return false;
    if (desde && (!item.fecha || String(item.fecha).slice(0, 10) < desde)) return false;
    if (hasta && (!item.fecha || String(item.fecha).slice(0, 10) > hasta)) return false;
    return true;
  }), [buscar, estado, hasta, items, medio]);

  const filtrados = useMemo(() => (
    tipo === 'TODOS'
      ? baseFiltrados
      : baseFiltrados.filter((item) => item.tipo === tipo)
  ), [baseFiltrados, tipo]);

  const totales = useMemo(() => filtrados.reduce((acc, item) => {
    const valor = Number(item.valor || 0);
    if (item.tipo === 'COBRO') acc.cobros += valor;
    else acc.pagos += valor;
    return acc;
  }, { cobros: 0, pagos: 0 }), [filtrados]);

  const cantCobros = useMemo(() => baseFiltrados.filter((item) => item.tipo === 'COBRO').length, [baseFiltrados]);
  const cantPagos = useMemo(() => baseFiltrados.filter((item) => item.tipo === 'PAGO').length, [baseFiltrados]);

  const limpiarFiltros = () => {
    setBuscar('');
    setEstado('TODOS');
    setMedio('TODOS');
    setDesde('');
    setHasta('');
  };

  const abrirFormulario = () => {
    setFormOpen(true);
    setError(null);
    setMensaje('');
    setForm({
      tipo: 'COBRO',
      medio: 'Efectivo',
      tercero: '',
      terceroRuc: '',
      documento: '',
      referencia: '',
      valor: '',
    });
  };

  const handleRegistrar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await tesoreriaAPI.registrar({
        tipo: form.tipo,
        medio: form.medio,
        tercero: form.tercero.trim(),
        terceroRuc: form.terceroRuc.trim(),
        documento: form.documento.trim(),
        referencia: form.referencia.trim(),
        valor: form.valor,
      });
      setFormOpen(false);
      setMensaje('Movimiento registrado y contabilizado correctamente.');
      await cargar();
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error
        ? e.response.data.error
        : 'No se pudo registrar el movimiento.');
    } finally {
      setGuardando(false);
    }
  };

  const confirmarAnular = async () => {
    setAnulando(true);
    setError(null);
    try {
      await tesoreriaAPI.anular(anularId);
      setAnularId(null);
      setMensaje('Movimiento anulado y asiento contable revertido.');
      await cargar();
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error
        ? e.response.data.error
        : 'No se pudo anular el movimiento.');
      setAnularId(null);
    } finally {
      setAnulando(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 pb-10 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 p-6 text-white shadow-xl shadow-indigo-500/10 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/80">Tesorería y flujo de caja</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Cobros y Pagos</h1>
              <p className="mt-2 max-w-2xl text-sm text-white/85">
                Movimientos de caja y banco, contabilizados automáticamente con partida doble.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/cuentas-por-cobrar"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
              >
                <span aria-hidden="true">📄</span> Cuentas por Cobrar
              </Link>
              <Link
                to="/escaner-factura"
                title="Registrar una compra por escaneo"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
              >
                <span aria-hidden="true">🛒</span> Compras
              </Link>
              <button
                onClick={abrirFormulario}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-black text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <span aria-hidden="true">+</span> Nuevo Movimiento
              </button>
            </div>
          </div>
        </header>

        {mensaje && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/20 dark:text-emerald-300">
            <span aria-hidden="true">✓</span>
            <span>{mensaje}</span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:text-rose-300">
            <span aria-hidden="true">!</span>
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Cobros</p>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">↓</span>
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">{fmtValor(totales.cobros)}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{cantCobros} movimientos de cobro</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Pagos</p>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">↑</span>
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight text-rose-600 dark:text-rose-400">{fmtValor(totales.pagos)}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{cantPagos} movimientos de pago</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:col-span-2 xl:col-span-1 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Saldo Neto</p>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">=</span>
            </div>
            <p className={`mt-2 text-2xl font-black tracking-tight ${totales.cobros - totales.pagos >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
              {fmtValor(totales.cobros - totales.pagos)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Cobros menos pagos del filtro</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setTipo('TODOS')}
                className={`rounded-xl px-3 py-2 text-sm font-bold transition ${tipo === 'TODOS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
              >
                Todos <span className={`ml-1 rounded-lg px-1.5 py-0.5 text-[11px] ${tipo === 'TODOS' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>{baseFiltrados.length}</span>
              </button>
              <button
                onClick={() => setTipo('COBRO')}
                className={`rounded-xl px-3 py-2 text-sm font-bold transition ${tipo === 'COBRO' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
              >
                ↓ Cobros de clientes <span className={`ml-1 rounded-lg px-1.5 py-0.5 text-[11px] ${tipo === 'COBRO' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>{cantCobros}</span>
              </button>
              <button
                onClick={() => setTipo('PAGO')}
                className={`rounded-xl px-3 py-2 text-sm font-bold transition ${tipo === 'PAGO' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
              >
                ↑ Pagos a proveedores <span className={`ml-1 rounded-lg px-1.5 py-0.5 text-[11px] ${tipo === 'PAGO' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>{cantPagos}</span>
              </button>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{filtrados.length} resultados</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-[minmax(240px,3fr)_180px_150px_150px_auto]">
            <div>
              <label htmlFor="buscar-movimiento" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Buscar</label>
              <input
                id="buscar-movimiento"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Nombre, documento, referencia o N.º"
                className={claseInput}
              />
            </div>
            <div>
              <label htmlFor="medio-filtro" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Medio</label>
              <select id="medio-filtro" value={medio} onChange={(e) => setMedio(e.target.value)} className={claseInput}>
                <option value="TODOS">Todos</option>
                <option value="Efectivo">Efectivo</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>
            </div>
            <div>
              <label htmlFor="desde" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Desde</label>
              <input id="desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={claseInput} />
            </div>
            <div>
              <label htmlFor="hasta" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Hasta</label>
              <input id="hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={claseInput} />
            </div>
            <div className="flex items-end">
              <button
                onClick={limpiarFiltros}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Limpiar
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70">
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Tercero</th>
                  <th className="px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Tipo</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Medio</th>
                  <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Valor</th>
                  <th className="px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Estado</th>
                  <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Cargando movimientos…</td>
                  </tr>
                )}
                {!loading && filtrados.map((item) => {
                  const esCobro = item.tipo === 'COBRO';
                  const esActivo = item.estado === 'ACTIVO';
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-black text-white"
                            style={{ background: colorAvatar(item.tercero) }}
                          >
                            {iniciales(item.tercero)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{item.tercero || 'Sin tercero'}</p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {item.numeroMovimiento} · {item.documento || item.referencia || '—'}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">{fmtFecha(item.fecha)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-bold ${esCobro
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
                          <span aria-hidden="true">{esCobro ? '↓' : '↑'}</span>
                          {esCobro ? 'Cobro' : 'Pago'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2 py-1 text-[11px] font-semibold ${item.medio === 'Transferencia'
                          ? 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                          {item.medio || '—'}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right font-mono text-sm font-black tabular-nums ${esCobro ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                        {fmtValor(item.valor, true)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-bold ${esActivo
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
                          {esActivo ? 'Activo' : 'Anulado'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {esActivo ? (
                          <button
                            onClick={() => { setAnularId(item.id); setError(null); }}
                            className="rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                          >
                            Anular
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!loading && filtrados.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center gap-2">
                        <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-xl dark:bg-slate-800">⇄</span>
                        <p className="font-semibold text-slate-700 dark:text-slate-200">No hay movimientos para este filtro</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Ajusta los filtros o registra un nuevo movimiento de tesorería.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {formOpen && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
            <div
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Tesorería</p>
                  <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white">Nuevo movimiento</h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Registra un cobro o pago y se contabiliza con partida doble.</p>
                </div>
                <button
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleRegistrar} className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="form-tipo" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Tipo</label>
                    <select
                      id="form-tipo"
                      value={form.tipo}
                      onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                      className={claseInput}
                    >
                      <option value="COBRO">Cobro</option>
                      <option value="PAGO">Pago</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="form-medio" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Medio</label>
                    <select
                      id="form-medio"
                      value={form.medio}
                      onChange={(e) => setForm({ ...form, medio: e.target.value })}
                      className={claseInput}
                    >
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia</option>
                      <option value="Tarjeta">Tarjeta</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="form-tercero" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Tercero</label>
                    <input
                      id="form-tercero"
                      value={form.tercero}
                      onChange={(e) => setForm({ ...form, tercero: e.target.value })}
                      placeholder="Cliente o proveedor"
                      className={claseInput}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="form-ruc" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">RUC / cédula</label>
                    <input
                      id="form-ruc"
                      value={form.terceroRuc}
                      onChange={(e) => setForm({ ...form, terceroRuc: e.target.value })}
                      placeholder="Opcional"
                      className={claseInput}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="form-documento" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Documento / factura</label>
                    <input
                      id="form-documento"
                      value={form.documento}
                      onChange={(e) => setForm({ ...form, documento: e.target.value })}
                      placeholder="Nº de factura o referencia"
                      className={claseInput}
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="form-referencia" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Referencia</label>
                    <input
                      id="form-referencia"
                      value={form.referencia}
                      onChange={(e) => setForm({ ...form, referencia: e.target.value })}
                      placeholder="Nº de cheque, operación…"
                      className={claseInput}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="form-valor" className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Valor</label>
                    <input
                      id="form-valor"
                      value={form.valor}
                      onChange={(e) => setForm({ ...form, valor: e.target.value })}
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="0.00"
                      className={`${claseInput} text-right font-mono`}
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Los datos se validan en el servidor.</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={guardando}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {guardando ? 'Registrando…' : 'Registrar movimiento'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {anularId && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setAnularId(null); }}
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
            <div
              className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/10 text-xl">⚠️</div>
              <h2 className="mt-3 text-lg font-black text-slate-900 dark:text-white">¿Anular movimiento?</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Esta acción revertirá el asiento contable asociado. No se puede deshacer.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setAnularId(null)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarAnular}
                  disabled={anulando}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {anulando ? 'Anulando…' : 'Sí, anular'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}