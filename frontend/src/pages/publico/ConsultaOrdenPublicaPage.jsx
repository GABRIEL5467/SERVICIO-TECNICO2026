import React, { useEffect, useMemo, useState } from 'react';

const API_BASE = 'http://localhost:8888/api';

const STEPS = [
  { key: 'INGRESADO', label: 'Recibido', icon: '📥' },
  { key: 'EN_REPARACION', label: 'En Diagnóstico / Reparación', icon: '🔬' },
  { key: 'ESPERANDO_APROBACION', label: 'Presupuesto / Aprobación', icon: '📋' },
  { key: 'TERMINADO', label: 'Listo para Retirar', icon: '✅' },
];

function stepIndex(estado) {
  if (estado === 'ESPERANDO_APROBACION') return 2;
  if (estado === 'TERMINADO' || estado === 'ENTREGADO') return 3;
  if (estado === 'EN_REPARACION') return 1;
  return 0;
}

export default function ConsultaOrdenPublicaPage() {
  const [orden, setOrden] = useState('');
  const [identificacion, setIdentificacion] = useState('');
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const consultar = async (o, id) => {
    if (!o || !id) { setError('Ingresa el número de orden y tu cédula/RUC.'); return; }
    setCargando(true); setError(''); setMensaje('');
    try {
      const url = `${API_BASE}/publico/consulta-orden?orden=${encodeURIComponent(o)}&identificacion=${encodeURIComponent(id)}`;
      const res = await fetch(url);
      if (!res.ok) {
        let msg = 'No encontramos una orden activa con ese número y documento de identidad.';
        try { msg = (await res.json())?.mensaje || msg; } catch { /* ignore */ }
        setError(msg); setDatos(null);
      } else {
        setDatos(await res.json());
      }
    } catch (e) {
      setError('No se pudo conectar con el servidor. Intenta nuevamente.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const o = params.get('orden') || '';
    const id = params.get('id') || params.get('identificacion') || '';
    if (o && id) {
      setOrden(o); setIdentificacion(id);
      consultar(o, id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indice = datos ? stepIndex(datos.estadoActual) : 0;

  const aprobar = async () => {
    if (!datos?.proformaAsociada) return;
    setConfirmando(true); setMensaje('');
    try {
      const res = await fetch(`${API_BASE}/publico/consulta-orden/aprobar-proforma`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numeroOrden: datos.numeroOrden,
          identificacion,
          proformaId: datos.proformaAsociada.proformaId,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMensaje(body?.mensaje || 'No se pudo aprobar la proforma.');
      else {
        setDatos(body);
        setMensaje('✅ Presupuesto aprobado. La reparación ha comenzado.');
        setConfirmando(false);
      }
    } catch (e) {
      setMensaje('Error de conexión al aprobar.');
      setConfirmando(false);
    }
  };

  const wa = () => {
    const t = '593984463249';
    window.open(`https://wa.me/${t}?text=${encodeURIComponent('Hola, quiero consultar el estado de mi orden.')}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-sans">
      <header className="bg-gradient-to-r from-emerald-700 to-emerald-900 px-4 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-lg font-bold">C</div>
          <div>
            <div className="font-bold leading-tight">Soporte COMSOFT</div>
            <div className="text-[11px] text-emerald-100">Amaguaña - Quito, Ecuador</div>
          </div>
        </div>
        <button type="button" onClick={wa} className="text-xs bg-white/15 hover:bg-white/25 px-3 py-2 rounded-full flex items-center gap-1">💬 WhatsApp</button>
      </header>

      <main className="max-w-xl mx-auto px-4 py-6">
        {!datos && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl">
            <h1 className="text-lg font-bold mb-1">Consulta del estado de tu equipo</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">Ingresa el número de orden y tu cédula o RUC para ver el avance en tiempo real.</p>
            <form onSubmit={(e) => { e.preventDefault(); consultar(orden, identificacion); }} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">N° de Orden</label>
                <input
                  value={orden} onChange={(e) => setOrden(e.target.value)} placeholder="ORD-0001"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-base placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Cédula o RUC</label>
                <input
                  value={identificacion} onChange={(e) => setIdentificacion(e.target.value)} placeholder="Cédula o RUC"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-base placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button disabled={cargando} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold disabled:opacity-50">
                {cargando ? 'Consultando...' : '🔍 Consultar Estado'}
              </button>
            </form>
            {error && <div className="mt-3 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/40 rounded-lg px-3 py-2">{error}</div>}
          </div>
        )}

        {datos && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button onClick={() => { setDatos(null); setError(''); }} className="text-xs text-slate-600 dark:text-slate-400 underline">← Nueva consulta</button>
              <span className="text-xs text-slate-600 dark:text-slate-400">{datos.numeroOrden}</span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">Seguimiento del equipo</h2>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${datos.estadoActual === 'TERMINADO' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-blue-500/20 text-blue-300'}`}>
                  {datos.estadoActual.replace(/_/g, ' ')}
                </span>
              </div>

              <ol className="relative border-l border-slate-200 dark:border-slate-700 ml-3 space-y-4">
                {STEPS.map((s, i) => {
                  const activo = i <= indice;
                  return (
                    <li key={s.key} className="ml-4">
                      <span className={`absolute -left-[9px] w-4 h-4 rounded-full border-2 ${activo ? 'bg-emerald-500 border-emerald-400' : 'bg-slate-100 dark:bg-slate-800 border-slate-600'}`} />
                      <div className={`text-sm ${activo ? 'text-white font-semibold' : 'text-slate-500'}`}>
                        <span className="mr-1">{s.icon}</span> {s.label}
                        {i === indice && <span className="ml-2 text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">actual</span>}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {datos.estadoActual === 'TERMINADO' && (
                <div className="mt-4 rounded-xl bg-emerald-500/15 border border-emerald-400/50 p-3 text-sm text-emerald-200">
                  🎉 ¡Tu equipo está listo! Puedes pasar a retirarlo en nuestro local.
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-400">Equipo</span><span>{datos.equipoResumen}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-400">Cliente</span><span className="text-right">{datos.clienteNombreEnmascarado}</span></div>
                <div className="flex justify-between"><span className="text-slate-600 dark:text-slate-400">Ingreso</span><span>{datos.fechaIngreso ? new Date(datos.fechaIngreso).toLocaleString() : '-'}</span></div>
                <div className="flex justify-between gap-3"><span className="text-slate-600 dark:text-slate-400 shrink-0">Falla reportada</span><span className="text-right">{datos.fallaReportada || '-'}</span></div>
                {datos.diagnosticoTecnicoPublico && (
                  <div className="mt-1 rounded-lg bg-slate-50 dark:bg-slate-950/60 p-3">
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Diagnóstico técnico</div>
                    <div className="text-slate-900 dark:text-white">{datos.diagnosticoTecnicoPublico}</div>
                  </div>
                )}
              </div>
            </div>

            {datos.proformaAsociada && (
              <div className="bg-white dark:bg-slate-900 border border-emerald-800/60 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold">Presupuesto {datos.proformaAsociada.numeroProforma}</h3>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${datos.proformaAsociada.estadoProforma === 'APROBADA' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {datos.proformaAsociada.estadoProforma}
                  </span>
                </div>
                <table className="w-full text-sm mb-3">
                  <thead>
                    <tr className="text-slate-600 dark:text-slate-400 text-xs uppercase">
                      <th className="text-left">Descripción</th>
                      <th className="text-right">Cant.</th>
                      <th className="text-right">Precio c/IVA</th>
                      <th className="text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.proformaAsociada.items.map((it, i) => (
                      <tr key={i} className="border-t border-slate-200 dark:border-slate-800">
                        <td className="py-2 text-slate-800 dark:text-slate-100">{it.descripcion}</td>
                        <td className="text-right">{it.cantidad}</td>
                        <td className="text-right">${Number(it.precioUnitarioConIva || 0).toFixed(2)}</td>
                        <td className="text-right">${Number(it.subtotalConIva || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-between font-bold text-emerald-700 dark:text-emerald-400">
                  <span>Total a pagar (IVA 15% incluido)</span>
                  <span>${Number(datos.proformaAsociada.totalConIva15 || 0).toFixed(2)}</span>
                </div>
                {datos.proformaAsociada.estadoProforma !== 'APROBADA' && (
                  <button
                    onClick={() => setConfirmando(true)}
                    className="mt-4 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold"
                  >
                    ✅ Aprobar Presupuesto e Iniciar Reparación
                  </button>
                )}
              </div>
            )}

            {mensaje && <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/40 rounded-lg px-3 py-2">{mensaje}</div>}
          </div>
        )}

        {confirmando && datos?.proformaAsociada && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm p-5">
              <h3 className="font-bold mb-2">¿Aprobar presupuesto?</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">Al aprobar, se iniciará la reparación y se descontarán los repuestos del inventario.</p>
              <div className="flex gap-2">
                <button onClick={() => setConfirmando(false)} className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600">Cancelar</button>
                <button onClick={aprobar} disabled={cargando} className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold disabled:opacity-50">
                  {cargando ? 'Aprobando...' : 'Sí, aprobar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}