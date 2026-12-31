import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { postventaAPI } from '../services/api';
import { Shield, Clock, RefreshCw, Wrench, Rocket, Link, Send, Phone } from 'lucide-react';

const formatFecha = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return String(iso);
  }
};

const tryCount = (res) => {
  const data = res?.data || {};
  if (typeof data === 'number') return data;
  if (data && typeof data.count === 'number') return data.count;
  if (data && typeof data.total === 'number') return data.total;
  if (Array.isArray(data)) return data.length;
  return 0;
};

export default function MantenimientoPreventivoPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [meses, setMeses] = useState(6);
  const [resumen, setResumen] = useState(null);
  const [listado, setListado] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState(null);
  const [mensajeIA, setMensajeIA] = useState('');
  const [enlaceWhatsApp, setEnlaceWhatsApp] = useState('');
  const [generando, setGenerando] = useState(false);
  const [tab, setTab] = useState('pendientes');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [r, l] = await Promise.all([
        postventaAPI.resumen(),
        postventaAPI.listado(meses),
      ]);
      setResumen(r.data);
      setListado(l.data);
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo cargar el listado de mantenimiento', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [meses]);

  const listadoFiltrado = listado.filter((o) => {
    const estado = o.estado || 'pendiente';
    if (tab === 'pendientes') return estado === 'pendiente';
    if (tab === 'enviados') return estado === 'enviado';
    if (tab === 'descartados') return estado === 'descartado';
    return true;
  });

  const abrirModal = (orden) => {
    setOrdenSeleccionada(orden);
    setMensajeIA('');
    setEnlaceWhatsApp('');
    setModalOpen(true);
  };

  const generarIA = async () => {
    if (!ordenSeleccionada) return;
    setGenerando(true);
    try {
      const req = {
        ordenId: ordenSeleccionada.ordenId,
        mesesIntervalo: meses,
        nombreCliente: ordenSeleccionada.cliente,
        telefono: ordenSeleccionada.clienteTelefono,
        equipo: [ordenSeleccionada.equipoTipo, ordenSeleccionada.equipoMarca, ordenSeleccionada.equipoModelo].filter(Boolean).join(' '),
      };
      const resp = await postventaAPI.generarRecordatorio(req);
      setMensajeIA(resp.data.mensajeIA);
      setEnlaceWhatsApp(resp.data.enlaceWhatsApp);
      addToast({ title: 'Mensaje IA generado', description: 'Copia el mensaje o ábrelo en WhatsApp', variant: 'success' });
    } catch (e) {
      addToast({ title: 'Error IA', description: 'No se pudo generar el mensaje', variant: 'destructive' });
    } finally {
      setGenerando(false);
    }
  };

  const marcarEnviado = async (ordenId) => {
    try {
      await postventaAPI.marcarEnviado(ordenId);
      addToast({ title: 'Recordatorio enviado', description: 'Fecha de recordatorio actualizada', variant: 'success' });
      fetchData();
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo marcar como enviado', variant: 'destructive' });
    }
  };

  const descartar = async (ordenId) => {
    if (!window.confirm('¿Descartar este recordatorio de mantenimiento?')) return;
    try {
      await postventaAPI.descartar(ordenId);
      addToast({ title: 'Recordatorio descartado', description: 'Ya no aparecerá en el listado', variant: 'success' });
      fetchData();
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo descartar', variant: 'destructive' });
    }
  };

  const resumenTotal = resumen ? tryCount({ data: resumen.totalOrdenes }) : 0;
  const resumenPendientes = resumen ? tryCount({ data: resumen.pendientesRecordatorio }) : 0;
  const resumenEnviados = resumen ? tryCount({ data: resumen.enviadas }) : 0;
  const resumenDescartados = resumen ? tryCount({ data: resumen.descartadas }) : 0;

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-slate-950 text-slate-900 dark:text-white pt-3 px-5 pb-6">
      {/* Cabecera Ejecutiva */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-900/30 flex items-center justify-center shadow-sm border border-slate-200 dark:border-slate-800/30">
            <Shield className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-700/30">
              FIDELIZACIÓN Y POST-VENTA IA
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Mantenimiento Preventivo</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Reactiva clientes antiguos mediante alertas inteligentes de limpieza, cambio de pasta térmica y revisión técnica.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto justify-end md:justify-start">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            {[3, 6, 12].map((m) => (
              <button
                key={m}
                onClick={() => setMeses(m)}
                className={`px-4 py-1.5 text-xs font-medium transition-colors border-x border-slate-200 dark:border-x-slate-700 last:border-0 ${meses === m ? 'bg-blue-600 text-white shadow-sm shadow-blue-900/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/30'}`}
              >
                {m} meses
              </button>
            ))}
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-800 text-white dark:text-slate-900 font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-4 h-4" /> 🔄 Actualizar
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-slate-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">TOTAL ÓRDENES ENTREGADAS</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{resumenTotal}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <Rocket className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">PENDIENTES RECORDATORIO</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{resumenPendientes}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-900/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">RECORDATORIOS ENVIADOS</p>
              <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">{resumenEnviados}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-900/10 flex items-center justify-center">
              <Send className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">DESCARTADOS</p>
              <p className="text-2xl font-bold text-slate-600 dark:text-slate-400 mt-1">{resumenDescartados}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-900/10 flex items-center justify-center">
              <Link className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Listado con pestañas */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tab === 'pendientes' ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-500'}`}>
              <Clock className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Órdenes listas para mantenimiento preventivo ({meses} meses)
            </h2>
          </div>
          {loading && <span className="text-xs text-sky-700 dark:text-sky-400 animate-pulse">Cargando…</span>}
        </div>

        <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 mb-4">
          <button
            onClick={() => setTab('pendientes')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${tab === 'pendientes' ? 'border-blue-600 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            ⏳ Pendientes
          </button>
          <button
            onClick={() => setTab('enviados')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${tab === 'enviados' ? 'border-sky-600 text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            ✅ Enviados
          </button>
          <button
            onClick={() => setTab('descartados')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${tab === 'descartados' ? 'border-rose-600 text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            🚫 Descartados
          </button>
        </div>

        {listadoFiltrado.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 text-slate-400 dark:text-slate-500">
              <Wrench className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Sin equipos pendientes de mantenimiento en este período</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm">
              Cuando entregues órdenes de servicio y cumplan el tiempo seleccionado, aparecerán aquí listas para contactar con IA.
            </p>
            <button
              onClick={() => navigate('/ordenes')}
              className="inline-flex items-center gap-2 whitespace-nowrap px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-900/20 transition-colors"
            >
              <Phone className="w-4 h-4" /> 📋 Ver Órdenes de Servicio
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse divide-y divide-slate-100 dark:divide-slate-800">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/30 text-left">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Cliente</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Teléfono</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Equipo</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase text-right">Meses transcurridos</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Próximo mantenimiento</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {listadoFiltrado.map((o) => (
                  <tr key={o.ordenId} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800/30 last:border-0">
                    <td className="px-4 py-3 text-sm font-medium">{o.cliente}</td>
                    <td className="px-4 py-3 text-sm">{o.clienteTelefono || '—'}</td>
                    <td className="px-4 py-3 text-sm">
                      <div>{[o.equipoTipo, o.equipoMarca, o.equipoModelo].filter(Boolean).join(' ')}</div>
                      {o.equipoNumeroSerie && <div className="text-xs text-slate-500 dark:text-slate-500">Serie: {o.equipoNumeroSerie}</div>}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-mono">{o.mesesTranscurridos}</td>
                    <td className="px-4 py-3 text-sm">{formatFecha(o.proximoMantenimiento)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => abrirModal(o)}
                        className="text-xs px-3 py-1.5 bg-blue-600/10 text-blue-700 dark:bg-blue-600/20 dark:text-blue-400 rounded hover:bg-blue-600/20 dark:hover:bg-blue-600/40 border border-blue-500/30 transition-colors"
                      >
                        IA + WhatsApp
                      </button>
                      <button
                        onClick={() => marcarEnviado(o.ordenId)}
                        className="ml-2 text-xs px-3 py-1.5 bg-green-600/10 text-green-700 dark:bg-green-600/20 dark:text-green-400 rounded hover:bg-green-600/20 dark:hover:bg-green-600/40 border border-green-500/30 transition-colors"
                      >
                        Enviado
                      </button>
                      <button
                        onClick={() => descartar(o.ordenId)}
                        className="ml-2 text-xs px-3 py-1.5 bg-rose-600/10 text-rose-700 dark:bg-rose-600/20 dark:text-rose-400 rounded hover:bg-rose-600/20 dark:hover:bg-rose-600/40 border border-rose-500/30 transition-colors"
                      >
                        Descartar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && ordenSeleccionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setModalOpen(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-2xl m-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Mensaje IA y WhatsApp</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white">&times;</button>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Cliente</label>
              <div className="text-sm font-medium">{ordenSeleccionada.cliente}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Equipo</label>
              <div className="text-sm">{[ordenSeleccionada.equipoTipo, ordenSeleccionada.equipoMarca, ordenSeleccionada.equipoModelo].filter(Boolean).join(' ')}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Mensaje generado por IA</label>
              <textarea
                value={mensajeIA}
                onChange={(e) => setMensajeIA(e.target.value)}
                rows={4}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-y"
              />
            </div>
            <div className="mb-4 flex items-center gap-3">
              <label className="text-xs text-slate-600 dark:text-slate-400">Enlace WhatsApp:</label>
              <input
                value={enlaceWhatsApp}
                readOnly
                className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              {enlaceWhatsApp && (
                <button
                  onClick={() => { navigator.clipboard.writeText(enlaceWhatsApp); addToast({ title: 'Enlace copiado', variant: 'success' }); }}
                  className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors text-xs"
                >
                  Copiar
                </button>
              )}
              {enlaceWhatsApp && (
                <a href={enlaceWhatsApp} target="_blank" rel="noopener noreferrer" className="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-500 transition-colors text-xs">
                  Abrir WhatsApp
                </a>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-white">Cerrar</button>
              <button onClick={generarIA} disabled={generando} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:opacity-50 transition-colors">
                {generando ? 'Generando…' : 'Generar mensaje IA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
