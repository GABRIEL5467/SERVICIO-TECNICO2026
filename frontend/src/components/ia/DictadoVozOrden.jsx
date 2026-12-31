import { useState, useRef, useEffect, useCallback } from 'react';
import { iaAPI } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { Mic, MicOff, X, Loader2, User, Package, Search, List } from 'lucide-react';

export default function DictadoVozOrden({ isOpen, onClose, onResultado }) {
  const { addToast } = useToast();
  const [escuchando, setEscuchando] = useState(false);
  const [transcripcion, setTranscripcion] = useState('');
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const transcripcionFinalRef = useRef('');

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (!SpeechRecognition) {
      setError('Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'es-EC';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let final = '';
      let interino = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcripcionParcial = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcripcionParcial + ' ';
        } else {
          interino += transcripcionParcial;
        }
      }
      setTranscripcion(final + interino);
      if (final) {
        transcripcionFinalRef.current += final + ' ';
      }
    };

    recognition.onend = () => {
      if (escuchando) {
        recognition.start();
      }
    };

    recognition.onerror = (event) => {
      console.error('Error reconocimiento de voz:', event.error);
      if (event.error === 'not-allowed') {
        setError('Permiso de micrófono denegado. Habilita el acceso al micrófono.');
        setEscuchando(false);
      } else if (event.error === 'audio-capture' || event.error === 'no-microphone') {
        setError('No se detecto un micrófono. Conecta un micrófono y vuelve a intentar.');
        setEscuchando(false);
      } else if (event.error === 'aborted') {
        setEscuchando(false);
      }
    };

    recognitionRef.current = recognition;
  }, [escuchando]);

  const toggleEscucha = useCallback(() => {
    if (!SpeechRecognition) return;
    if (escuchando) {
      recognitionRef.current.stop();
      setEscuchando(false);
    } else {
      setTranscripcion('');
      transcripcionFinalRef.current = '';
      setError(null);
      recognitionRef.current.start();
      setEscuchando(true);
    }
  }, [escuchando, SpeechRecognition]);

  const limpiarTranscripcion = useCallback(() => {
    setTranscripcion('');
    transcripcionFinalRef.current = '';
    setResultado(null);
    setError(null);
  }, []);

  const parsearOrdenVoz = useCallback(async () => {
    const texto = transcripcionFinalRef.current || transcripcion;
    if (!texto.trim()) {
      addToast({ title: 'Sin transcripcion', description: 'No hay texto de voz para procesar', variant: 'warning' });
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const response = await iaAPI.parsearOrdenVoz({ transcripcionTexto: texto });
      const data = response.data;
      setResultado(data);
      addToast({ title: 'Orden procesada', description: 'Datos extraidos de la transcripcion de voz', variant: 'success' });
      if (onResultado) {
        onResultado(data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al procesar orden por voz';
      setError(msg);
      addToast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setCargando(false);
    }
  }, [transcripcion, transcripcionFinalRef, addToast, onResultado]);

  if (!isOpen) return null;

  const noSoportado = !SpeechRecognition;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Mic className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Dictado por Voz</h2>
          </div>
          <button onClick={onClose} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Dicta los datos del cliente y el equipo. El sistema llenara automáticamente
          el formulario de Nueva Orden de Servicio.
        </p>

        {noSoportado && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm mb-4">
            Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.
          </div>
        )}

        {/* Boton microfono */}
        <button
          onClick={toggleEscucha}
          disabled={noSoportado || cargando}
          className={`w-full py-8 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all ${
            escuchando
              ? 'bg-cyan-600/20 border-2 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
              : 'bg-slate-100 dark:bg-slate-800 border border-slate-600 hover:bg-slate-700 hover:border-slate-500'
          }`}
        >
          {escuchando ? (
            <>
              <MicOff className="w-10 h-10 text-cyan-400 animate-pulse" />
              <span className="text-cyan-400 font-bold text-sm uppercase tracking-wider">Escuchando...</span>
            </>
          ) : (
            <>
              <Mic className="w-10 h-10 text-slate-600 dark:text-slate-400" />
              <span className="text-slate-600 dark:text-slate-400 font-bold text-sm uppercase tracking-wider">Presiona para dictar</span>
            </>
          )}
        </button>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Area de transcripcion */}
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-2">
            <List className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-tighter">Transcripcion</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-3 min-h-[80px] text-sm text-slate-900 dark:text-white leading-relaxed whitespace-pre-wrap font-mono">
            {transcripcion || transcripcionFinalRef.current || '...'}
          </div>
          <div className="flex gap-2 mt-2">
            <button
              onClick={limpiarTranscripcion}
              className="flex-1 px-3 py-2 text-xs text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/50 border border-slate-600 rounded hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors"
            >
              Limpiar
            </button>
            <button
              onClick={parsearOrdenVoz}
              disabled={cargando || (!transcripcion && !transcripcionFinalRef.current)}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-500 disabled:opacity-50 transition-colors"
            >
              {cargando ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Procesar con IA'}
            </button>
          </div>
        </div>

        {/* Resultado */}
        {resultado && (
          <div className="mt-6 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-100/50 dark:bg-slate-800/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Datos Extraidos</h3>
            </div>
            <div className="space-y-2">
              {resultado.clienteNombre && (
                <div className="flex justify-between items-center p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Cliente</span>
                  <span className="text-sm text-slate-900 dark:text-white font-medium">{resultado.clienteNombre}</span>
                </div>
              )}
              {resultado.tipoEquipo && (
                <div className="flex justify-between items-center p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Tipo Equipo</span>
                  <span className="text-sm text-slate-900 dark:text-white font-medium">{resultado.tipoEquipo}</span>
                </div>
              )}
              {resultado.marca && (
                <div className="flex justify-between items-center p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Marca</span>
                  <span className="text-sm text-slate-900 dark:text-white font-medium">{resultado.marca}</span>
                </div>
              )}
              {resultado.modelo && (
                <div className="flex justify-between items-center p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Modelo</span>
                  <span className="text-sm text-slate-900 dark:text-white font-medium">{resultado.modelo}</span>
                </div>
              )}
              {resultado.fallaReportada && (
                <div className="p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Falla Reportada</span>
                  <span className="text-sm text-slate-900 dark:text-white">{resultado.fallaReportada}</span>
                </div>
              )}
              {resultado.accesoriosEntregados && (
                <div className="flex justify-between items-center p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400">Accesorios</span>
                  <span className="text-sm text-slate-900 dark:text-white font-medium">{resultado.accesoriosEntregados}</span>
                </div>
              )}
              {resultado.observacionesFisicas && (
                <div className="p-2 bg-white dark:bg-slate-900/50 rounded border border-slate-200 dark:border-slate-700/50">
                  <span className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Observaciones Fisicas</span>
                  <span className="text-sm text-slate-900 dark:text-white">{resultado.observacionesFisicas}</span>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                if (onResultado) onResultado(resultado);
                onClose();
              }}
              className="mt-4 w-full py-2 px-4 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
            >
              Aplicar al formulario
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
