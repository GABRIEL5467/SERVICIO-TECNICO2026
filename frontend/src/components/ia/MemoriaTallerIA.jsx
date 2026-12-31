import { useState, useEffect, useRef } from 'react';
import { iaAPI } from '../../services/api';
import { Loader2, RefreshCw, Brain, CheckCircle } from 'lucide-react';

const ESTADOS_ACTIVOS = ['INGRESADO', 'EN_PROCESO'];

export default function MemoriaTallerIA({ ordenId, tipoEquipo, marca, modelo, fallaActual, estadoOrden, onAplicarSolucion }) {
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  const puedeBuscar = ESTADOS_ACTIVOS.includes(estadoOrden) && (marca || modelo || fallaActual);

  const buscar = async () => {
    if (!puedeBuscar) return;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const response = await iaAPI.buscarAntecedentes(
        { ordenId, tipoEquipo, marca, modelo, fallaActual },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setResultado(response.data);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err.response?.data?.message || err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    if (!puedeBuscar) {
      setResultado(null);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      buscar();
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordenId, tipoEquipo, marca, modelo, fallaActual, estadoOrden]);

  if (!puedeBuscar) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
        <span>Buscando reparaciones similares en el historial del taller...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs">
        <span>🧠 Memoria del taller: Error al buscar antecedentes.</span>
        <button onClick={buscar} className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
          <RefreshCw className="w-3 h-3" /> Reintentar
        </button>
      </div>
    );
  }

  if (!resultado) return null;

  if (!resultado.hayCoincidencias) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs">
        <span className="flex items-center gap-1.5">
          <Brain className="w-3.5 h-3.5 text-slate-500" />
          Memoria del taller: Sin antecedentes previos para esta falla.
        </span>
        <button onClick={buscar} className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
          <RefreshCw className="w-3 h-3" /> Actualizar
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-cyan-700/60 bg-cyan-950/30 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-cyan-300 text-sm font-semibold">
          <Brain className="w-4 h-4" />
          {resultado.resumenAlerta}
        </div>
        <button onClick={buscar} className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 text-xs">
          <RefreshCw className="w-3.5 h-3.5" /> Reanalizar
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {(resultado.casosRelacionados || []).map((caso, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">Orden #{caso.numeroOrden}</span>
              <span className="text-[10px] text-slate-600 dark:text-slate-400">{caso.fecha}</span>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                caso.nivelSimilitud === 'Alta'
                  ? 'bg-emerald-900/40 text-emerald-300 border-emerald-700/60'
                  : 'bg-amber-900/40 text-amber-300 border-amber-700/60'
              }`}>
                {caso.nivelSimilitud}
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="text-slate-500">Falla pasada:</span> {caso.fallaPasada}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="text-slate-500">Solucion aplicada:</span> {caso.solucionAplicada}
            </div>
            {onAplicarSolucion && (
              <button
                onClick={() => onAplicarSolucion(caso.solucionAplicada)}
                className="mt-1 text-xs px-2.5 py-1 rounded-md bg-cyan-700/40 hover:bg-cyan-700/60 text-cyan-200 border border-cyan-600/40 transition-colors flex items-center gap-1"
              >
                <CheckCircle className="w-3 h-3" /> Usar solucion
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}