import { useState, useCallback } from 'react';
import { iaAPI } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { Search, ShieldCheck, Clock, FileText, List, AlertTriangle, RefreshCw, X } from 'lucide-react';

export default function CopilotoGarantiaModal({ isOpen, onClose, numeroSerieInicial }) {
  const { addToast } = useToast();
  const [numeroSerie, setNumeroSerie] = useState(numeroSerieInicial || '');
  const [fallaReclamada, setFallaReclamada] = useState('');
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);

  const evaluarGarantia = useCallback(async () => {
    const nro = (numeroSerie || '').trim();
    if (!nro) {
      addToast({ title: 'Serie requerida', description: 'Ingresa un IMEI o número de serie', variant: 'warning' });
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const response = await iaAPI.evaluarGarantia({
        numeroSerieImei: nro,
        fallaReclamada
      });
      const data = response.data;
      setResultado(data);
      if (!data.encontrado) {
        addToast({ title: 'No encontrado', description: 'El IMEI/Serie no existe en el inventario', variant: 'warning' });
      } else {
        addToast({ title: 'Garantía evaluada', description: 'Veredicto: ' + data.veredictoSugerido, variant: data.dentroDePlazo30Dias === true ? 'success' : 'warning' });
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al evaluar garantía';
      setError(msg);
      addToast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setCargando(false);
    }
  }, [numeroSerie, fallaReclamada, addToast]);

  const veredictoColor = resultado?.veredictoSugerido === 'CUBRE_GARANTIA' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    : resultado?.veredictoSugerido === 'REVISAR_FISICO' ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    : resultado?.veredictoSugerido === 'FUERA_DE_PLAZO' ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
    : 'text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50';

  const veredictoLabel = resultado?.veredictoSugerido === 'CUBRE_GARANTIA' ? 'Cubre Garantía'
    : resultado?.veredictoSugerido === 'REVISAR_FISICO' ? 'Revisar Físico'
    : resultado?.veredictoSugerido === 'FUERA_DE_PLAZO' ? 'Fuera de Plazo'
    : resultado?.veredictoSugerido === 'NO_ENCONTRADO' ? 'No Encontrado'
    : '-';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl mx-4 p-6 max-h-[90vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">🛡️ Copiloto de Garantías IMEI/Serie</h2>
          </div>
          <button onClick={onClose} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Escanea o escribe un IMEI/Serie para ver su trazabilidad completa y el dictamen de cobertura de garantía (30 días calendario).
          </p>
        </div>

        {/* Formulario de entrada */}
        <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">IMEI / Número de Serie</label>
              <input
                value={numeroSerie}
                onChange={(e) => setNumeroSerie(e.target.value)}
                placeholder="Ej: 355905240858747"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                spellCheck={false}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Falla Reclamada</label>
              <input
                value={fallaReclamada}
                onChange={(e) => setFallaReclamada(e.target.value)}
                placeholder="Ej: No enciende, pantalla rota..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={evaluarGarantia}
                disabled={cargando || !numeroSerie.trim()}
                className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-colors ${
                  cargando || !numeroSerie.trim()
                    ? 'bg-slate-600 text-slate-600 dark:text-slate-300 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {cargando ? <><RefreshCw className="w-4 h-4 animate-spin" /></> : <><Search className="w-4 h-4" /></>}
                {cargando ? 'Evaluando...' : 'Evaluar Garantía'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {!resultado && (
          <div className="flex items-center justify-center py-10 text-slate-500">
            <p>Ingresa un IMEI/Serie y presiona "Evaluar Garantía"</p>
          </div>
        )}

        {resultado && !resultado.encontrado && (
          <div className="mb-6 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-rose-700 dark:text-rose-400" />
              <div>
                <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">IMEI/Serie no encontrado</h3>
                <p className="text-xs text-rose-200">{resultado.numeroSerieImei} no existe en el inventario del taller.</p>
              </div>
            </div>
          </div>
        )}

        {resultado && resultado.encontrado && (
          <>
            {/* Veredicto */}
            <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-medium">Veredicto Sugerido</p>
                  <p className={`text-sm font-bold ${veredictoColor}`}>
                    {veredictoLabel}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 uppercase font-medium">Días Transcurridos</p>
                  <p className={`text-sm font-bold ${resultado.dentroDePlazo30Dias === true ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {resultado.diasTranscurridos != null ? resultado.diasTranscurridos + ' días' : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  resultado.dentroDePlazo30Dias === true
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                }`}>
                  {resultado.dentroDePlazo30Dias === true ? '✓ Dentro de Plazo (30 días)' : '✗ Fuera de Plazo'}
                </span>
              </div>
            </div>

            {/* Análisis Técnico-Legal */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Análisis Técnico-Legal</h3>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-sm text-slate-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                {resultado.analisisTecnicoLegal}
              </div>
            </div>

            {/* Historial de Trazabilidad */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <List className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Historial de Trazabilidad</h3>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-white dark:bg-slate-900/50 text-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400 w-24">Fecha</th>
                      <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400 w-20">Tipo Evento</th>
                      <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">Descripción</th>
                      <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">Documento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {resultado.historialTrazabilidad.map((evento, i) => (
                      <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-300">{evento.fecha}</td>
                        <td className="px-3 py-2 text-slate-900 dark:text-white">{evento.tipoEvento}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{evento.descripcion}</td>
                        <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{evento.documento}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/50 flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors rounded-lg"
              >
                Cerrar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
