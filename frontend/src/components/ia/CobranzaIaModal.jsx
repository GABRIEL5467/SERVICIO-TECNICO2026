import { useState, useCallback, useEffect } from 'react';
import { iaAPI } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { Copy, AlertTriangle, ShieldAlert, Clock, Phone, FileText, RefreshCw, X } from 'lucide-react';

export default function CobranzaIaModal({ isOpen, onClose, clienteId, clienteNombre, clienteTelefono }) {
  const { addToast } = useToast();
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [mensajePreventivoEdit, setMensajePreventivoEdit] = useState('');
  const [mensajeFormalEdit, setMensajeFormalEdit] = useState('');

  useEffect(() => {
    setResultado(null);
    setError(null);
    setMensajePreventivoEdit('');
    setMensajeFormalEdit('');
  }, [clienteId]);

  const generarCobranza = useCallback(async () => {
    if (!clienteId) return;
    setCargando(true);
    setError(null);
    try {
      const response = await iaAPI.redactarCobranza({ clienteId });
      const data = response.data;
      setResultado(data);
      setMensajePreventivoEdit(data.mensajePreventivo || '');
      setMensajeFormalEdit(data.mensajeFormalVencido || '');
      addToast({
        title: 'Cobranza IA generada',
        description: 'Nivel de riesgo: ' + data.nivelRiesgoCliente,
        variant: data.nivelRiesgoCliente === 'ALTO' ? 'destructive' : 'success'
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al generar cobranza';
      setError(msg);
      addToast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setCargando(false);
    }
  }, [clienteId, addToast]);

  const riesgoColor = resultado?.nivelRiesgoCliente === 'ALTO' ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
    : resultado?.nivelRiesgoCliente === 'MEDIO' ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';

  const riesgoIcon = resultado?.nivelRiesgoCliente === 'ALTO' ? <ShieldAlert className="w-4 h-4" />
    : resultado?.nivelRiesgoCliente === 'MEDIO' ? <AlertTriangle className="w-4 h-4" />
    : <Clock className="w-4 h-4" />;

  const whatsappUrl = (mensaje, telefono) => {
    if (!telefono) return null;
    const clean = telefono.replace(/\s/g, '').replace('+', '');
    return `https://wa.me/${clean}?text=${encodeURIComponent(mensaje)}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl mx-4 p-6 max-h-[90vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-700 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">🤖 Redactar Cobro IA</h2>
          </div>
          <button onClick={onClose} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Genera mensajes de cobranza empática para <span className="font-medium text-slate-900 dark:text-white">{clienteNombre}</span>
            basado en su historial de facturas pendientes y vencidas.
          </p>
        </div>

        {cargando && (
          <div className="flex items-center justify-center py-4 text-slate-600 dark:text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin" /> Analizando historial del cliente...
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {resultado && (
          <>
            {/* Resumen de riesgo */}
            <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-medium">Nivel de Riesgo del Cliente</p>
                  <p className={`text-sm font-bold ${riesgoColor}`}>
                    {riesgoIcon} {resultado.nivelRiesgoCliente}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 uppercase font-medium">Total Pendiente</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">${resultado.totalPendiente?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-slate-600 dark:text-slate-400 block">Facturas Pendientes</span>
                  <span className="text-slate-900 dark:text-white font-mono">{resultado.facturasPendientes}</span>
                </div>
                <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-slate-600 dark:text-slate-400 block">Facturas Vencidas</span>
                  <span className="text-slate-900 dark:text-white font-mono">{resultado.facturasVencidas}</span>
                </div>
                <div className="bg-white dark:bg-slate-900/50 p-2 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-slate-600 dark:text-slate-400 block">Días Máx. Mora</span>
                  <span className="text-slate-900 dark:text-white font-mono">{resultado.diasMoraMaximos}</span>
                </div>
              </div>
            </div>

            {/* Mensaje Preventivo */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Mensaje Preventivo (amable)</h3>
              </div>
              <textarea
                value={mensajePreventivoEdit}
                onChange={(e) => setMensajePreventivoEdit(e.target.value)}
                rows={4}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder="Mensaje preventivo..."
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setMensajePreventivoEdit(resultado.mensajePreventivo || '')}
                  className="flex-1 px-3 py-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border border-slate-600 rounded hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors"
                >
                  Restablecer original
                </button>
                {clienteTelefono && (
                  <a
                    href={whatsappUrl(mensajePreventivoEdit, clienteTelefono)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-500 transition-colors flex items-center justify-center gap-1"
                  >
                    <Phone className="w-3 h-3" /> Enviar por WhatsApp
                  </a>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(mensajePreventivoEdit);
                    addToast({ title: 'Copiado', description: 'Mensaje preventivo copiado al portapapeles', variant: 'success' });
                  }}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border border-slate-600 rounded hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Mensaje Formal Vencido */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Mensaje Formal Vencido (firme)</h3>
              </div>
              <textarea
                value={mensajeFormalEdit}
                onChange={(e) => setMensajeFormalEdit(e.target.value)}
                rows={4}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500 outline-none"
                placeholder="Mensaje formal vencido..."
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setMensajeFormalEdit(resultado.mensajeFormalVencido || '')}
                  className="flex-1 px-3 py-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border border-slate-600 rounded hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors"
                >
                  Restablecer original
                </button>
                {clienteTelefono && (
                  <a
                    href={whatsappUrl(mensajeFormalEdit, clienteTelefono)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 text-xs font-medium bg-amber-600 text-white rounded hover:bg-amber-500 transition-colors flex items-center justify-center gap-1"
                  >
                    <Phone className="w-3 h-3" /> Enviar por WhatsApp
                  </a>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(mensajeFormalEdit);
                    addToast({ title: 'Copiado', description: 'Mensaje formal copiado al portapapeles', variant: 'success' });
                  }}
                  className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border border-slate-600 rounded hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Tabla de facturas pendientes */}
            <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-tighter mb-2">Facturas Pendientes / Vencidas</h3>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-white dark:bg-slate-900/50 text-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">N° Factura</th>
                      <th className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">Total</th>
                      <th className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">Días Vencida</th>
                      <th className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {resultado.facturas.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-3 py-2 font-mono text-slate-900 dark:text-white">{f.numeroFacturaCompleto}</td>
                        <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">${f.totalFactura?.toFixed(2) || '0.00'}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-xs ${f.diasVencida && f.diasVencida > 30 ? 'text-rose-400' : 'text-slate-600 dark:text-slate-400'}`}>
                            {f.diasVencida != null ? f.diasVencida + ' días' : 'N/A'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-xs px-1.5 py-0.5 rounded ${f.estadoFactura === 'ANULADA' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                            {f.estadoFactura}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            </>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-700/50 flex items-center justify-between">
          <button
            onClick={generarCobranza}
            disabled={cargando}
            className={`px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
              cargando
                ? 'bg-slate-600 text-slate-600 dark:text-slate-300 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-500'
            }`}
          >
            {cargando ? (
              <><RefreshCw className="w-4 h-4 animate-spin mr-1" /> Generando...</>
            ) : resultado ? (
              <><FileText className="w-4 h-4 mr-1" /> Regenerar Mensajes</>
            ) : (
              <><FileText className="w-4 h-4 mr-1" /> 🤖 Generar Cobranza IA</>
            )}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors rounded-lg"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
