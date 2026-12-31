import { useState, useEffect } from 'react';
import { iaAPI } from '../../services/api';
import { Button } from '../ui';
import { Loader2, CheckCircle2, X, ShieldAlert, ShieldCheck } from 'lucide-react';

export default function ModalControlCalidadIA({ isOpen, orden, onConfirm, onCancel }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [checked, setChecked] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !orden) return;
    setLoading(true);
    setData(null);
    setChecked({});
    setError(null);
    const payload = {
      tipoEquipo: orden.equipoTipo,
      marca: orden.equipoMarca,
      modelo: orden.equipoModelo,
      fallaReportada: orden.descripcion,
      observacionesRecepcion: orden.observaciones,
      trabajoRealizado: orden.observaciones,
      repuestosUsados: (orden.repuestos || []).map((r) => r.repuestoNombre || r.nombre || 'Repuesto'),
    };
    iaAPI.controlCalidad(payload)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || err.message || 'Error'))
      .finally(() => setLoading(false));
  }, [isOpen, orden]);

  if (!isOpen) return null;

  const allChecked = data && data.checklistVerificacion && data.checklistVerificacion.length > 0 &&
    data.checklistVerificacion.every((it) => checked[it.id]);

  const riskColor = data?.nivelRiesgoGarantia === 'ALTO'
    ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
    : data?.nivelRiesgoGarantia === 'MEDIO'
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400" />
            Control de Calidad - Riesgo de Garantia
          </h2>
          <button onClick={onCancel} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading && (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm text-slate-600 dark:text-slate-300">Analizando riesgos de garantia y generando pruebas finales...</p>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {data && (
          <>
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold mb-3 ${riskColor}`}>
              {data.nivelRiesgoGarantia === 'ALTO' ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
              Riesgo {data.nivelRiesgoGarantia}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{data.advertenciaPrincipal}</p>

            <div className="space-y-3">
              {(data.checklistVerificacion || []).map((it) => (
                <label key={it.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer hover:border-slate-700">
                  <input
                    type="checkbox"
                    checked={!!checked[it.id]}
                    onChange={(e) => setChecked((p) => ({ ...p, [it.id]: e.target.checked }))}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{it.puntoControl}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{it.motivoTecnico}</p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <Button variant="outline" onClick={onCancel}>Cancelar / Volver a revisar</Button>
              <Button disabled={!allChecked} onClick={onConfirm} className="bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Confirmar Orden TERMINADA
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}