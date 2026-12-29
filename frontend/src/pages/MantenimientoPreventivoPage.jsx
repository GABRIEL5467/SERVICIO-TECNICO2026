import React, { useState, useEffect } from 'react';
import { useToast } from '../components/ui/Toast';
import { postventaAPI } from '../services/api';

export default function MantenimientoPreventivoPage() {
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

  return (
    <div className="p-6 bg-slate-900 text-slate-100 min-h-screen pt-3 pb-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Mantenimiento Preventivo</h1>
          <p className="text-slate-400 text-sm">Recordatorios post-venta con IA y WhatsApp</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setMeses(6)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${meses === 6 ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            6 meses
          </button>
          <button
            onClick={() => setMeses(12)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${meses === 12 ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            12 meses
          </button>
        </div>
      </div>

      {resumen && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total órdenes entregadas</div>
            <div className="text-2xl font-bold">{resumen.totalOrdenes}</div>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Pendientes recordatorio</div>
            <div className="text-2xl font-bold text-amber-400">{resumen.pendientesRecordatorio}</div>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Recordatorios enviados</div>
            <div className="text-2xl font-bold text-blue-400">{resumen.enviadas}</div>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Descartados</div>
            <div className="text-2xl font-bold text-slate-500">{resumen.descartadas}</div>
          </div>
        </div>
      )}

      <div className="bg-slate-850 p-6 rounded-xl border border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Órdenes listas para mantenimiento preventivo ({meses} meses)</h2>
          {loading && <span className="text-xs text-blue-400 animate-pulse">Cargando...</span>}
        </div>

        {listado.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            No hay órdenes que requieran mantenimiento preventivo en este intervalo.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="pb-3 font-semibold">Cliente</th>
                  <th className="pb-3 font-semibold">Teléfono</th>
                  <th className="pb-3 font-semibold">Equipo</th>
                  <th className="pb-3 font-semibold text-right">Meses transcurridos</th>
                  <th className="pb-3 font-semibold">Próximo mantenimiento</th>
                  <th className="pb-3 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {listado.map((o) => (
                  <tr key={o.ordenId} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 text-sm font-medium">{o.cliente}</td>
                    <td className="py-3 text-sm">{o.clienteTelefono || '—'}</td>
                    <td className="py-3 text-sm">
                      <div>{[o.equipoTipo, o.equipoMarca, o.equipoModelo].filter(Boolean).join(' ')}</div>
                      {o.equipoNumeroSerie && <div className="text-xs text-slate-500">Serie: {o.equipoNumeroSerie}</div>}
                    </td>
                    <td className="py-3 text-sm text-right font-mono">{o.mesesTranscurridos}</td>
                    <td className="py-3 text-sm">
                      {o.proximoMantenimiento ? new Date(o.proximoMantenimiento).toLocaleDateString('es-EC') : '—'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => abrirModal(o)}
                        className="text-xs px-3 py-1.5 bg-blue-600/20 text-blue-400 rounded hover:bg-blue-600/40 border border-blue-500/30 transition-colors"
                      >
                        IA + WhatsApp
                      </button>
                      <button
                        onClick={() => marcarEnviado(o.ordenId)}
                        className="ml-2 text-xs px-3 py-1.5 bg-green-600/20 text-green-400 rounded hover:bg-green-600/40 border border-green-500/30 transition-colors"
                      >
                        Enviado
                      </button>
                      <button
                        onClick={() => descartar(o.ordenId)}
                        className="ml-2 text-xs px-3 py-1.5 bg-rose-600/20 text-rose-400 rounded hover:bg-rose-600/40 border border-rose-500/30 transition-colors"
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
          <div className="bg-slate-850 rounded-xl border border-slate-700 shadow-2xl w-full max-w-2xl m-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Mensaje IA y WhatsApp</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">&times;</button>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-400 mb-1">Cliente</label>
              <div className="text-sm font-medium">{ordenSeleccionada.cliente}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-400 mb-1">Equipo</label>
              <div className="text-sm">{[ordenSeleccionada.equipoTipo, ordenSeleccionada.equipoMarca, ordenSeleccionada.equipoModelo].filter(Boolean).join(' ')}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-400 mb-1">Mensaje generado por IA</label>
              <textarea
                value={mensajeIA}
                onChange={(e) => setMensajeIA(e.target.value)}
                rows={4}
                className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none resize-y"
              />
            </div>
            <div className="mb-4 flex items-center gap-3">
              <label className="text-xs text-slate-400">Enlace WhatsApp:</label>
              <input
                value={enlaceWhatsApp}
                readOnly
                className="flex-1 bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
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
              <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-slate-300 hover:text-white">Cerrar</button>
              <button onClick={generarIA} disabled={generando} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:opacity-50 transition-colors">
                {generando ? 'Generando...' : 'Generar mensaje IA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
