import { useState, useRef, useEffect } from 'react';
import { iaAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Send, Loader2, ChevronDown, ChevronUp, Bot, User } from 'lucide-react';

const CHIPS = [
  '📊 Resumen de órdenes por estado este mes',
  '⚠️ Repuestos con stock bajo más utilizados',
  '🏆 Top 5 marcas más reparadas',
  '👨‍🔧 Carga de trabajo actual por técnico',
];

export default function AnalistaNegocioChat() {
  const { user } = useAuth();
  const [mensajes, setMensajes] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mensajes, loading]);

  if (!user || user.rol !== 'ADMIN') return null;

  const enviar = async (pregunta) => {
    const texto = (pregunta || input).trim();
    if (!texto || loading) return;
    setInput('');
    setMensajes((prev) => [...prev, { rol: 'admin', texto }]);
    setLoading(true);
    try {
      const response = await iaAPI.analistaNegocio({ pregunta: texto });
      const data = response.data || {};
      setMensajes((prev) => [
        ...prev,
        {
          rol: 'ia',
          texto: data.respuestaEjecutiva || 'Sin respuesta.',
          datos: data.datosCrudos || [],
          sql: data.sqlGenerado || '',
        },
      ]);
    } catch (err) {
      setMensajes((prev) => [
        ...prev,
        {
          rol: 'ia',
          texto: err.response?.data?.message || 'Error al consultar el analista. Intenta de nuevo.',
          datos: [],
          sql: '',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
        <Bot className="w-4 h-4 text-cyan-400" />
        Analista de Negocio IA
      </div>

      {/* Chips de preguntas rápidas */}
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => enviar(chip)}
            disabled={loading}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:bg-slate-800 hover:text-slate-900 dark:text-white transition-colors disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Área de conversación */}
      <div
        ref={scrollRef}
        className="h-64 overflow-y-auto space-y-3 rounded-lg bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 p-3"
      >
        {mensajes.length === 0 && (
          <p className="text-xs text-slate-500 text-center mt-20">
            Haz una pregunta sobre tu negocio y el analista consultará los datos reales.
          </p>
        )}
        {mensajes.map((m, idx) => (
          <Burbuja key={idx} mensaje={m} />
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            Analizando datos...
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Pregunta sobre tu negocio..."
          className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
        />
        <button
          onClick={() => enviar()}
          disabled={loading || !input.trim()}
          className="p-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50 transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function Burbuja({ mensaje }) {
  const [mostrarTabla, setMostrarTabla] = useState(false);
  const esAdmin = mensaje.rol === 'admin';
  const columnas = mensaje.datos && mensaje.datos.length > 0 ? Object.keys(mensaje.datos[0]) : [];

  return (
    <div className={`flex ${esAdmin ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
          esAdmin
            ? 'bg-cyan-700/40 text-cyan-100 border border-cyan-600/40'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-200 border border-slate-200 dark:border-slate-700'
        }`}
      >
        <div className="flex items-center gap-1.5 mb-1 text-[10px] opacity-70">
          {esAdmin ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
          {esAdmin ? 'Administrador' : 'Analista IA'}
        </div>
        <div className="whitespace-pre-wrap leading-relaxed">{mensaje.texto}</div>
        {!esAdmin && mensaje.datos && mensaje.datos.length > 0 && (
          <div className="mt-2">
            <button
              onClick={() => setMostrarTabla((v) => !v)}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              {mostrarTabla ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              Ver tabla de datos
            </button>
            {mostrarTabla && (
              <div className="mt-2 overflow-x-auto rounded border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-slate-600 dark:text-slate-300">
                  <thead className="bg-white dark:bg-slate-900/80 text-slate-800 dark:text-slate-100">
                    <tr>
                      {columnas.map((col) => (
                        <th key={col} className="px-2 py-1 text-left font-semibold text-slate-600 dark:text-slate-400">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {mensaje.datos.map((fila, i) => (
                      <tr key={i}>
                        {columnas.map((col) => (
                          <td key={col} className="px-2 py-1 text-slate-800 dark:text-slate-100">
                            {String(fila[col] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}