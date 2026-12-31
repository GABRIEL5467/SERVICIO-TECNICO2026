import { useEffect, useMemo, useState } from 'react';
import { inventarioAPI, proformasAPI } from '../../services/api';
import { AlertCircle, Check, CheckCircle2, Hash, Loader2, ScanLine, X } from 'lucide-react';

const formatoFecha = (valor) => (valor ? String(valor).slice(0, 10) : '-');

export default function SelectorSeriesSalidaModal({ isOpen, onClose, proforma, onSuccess }) {
  const serializedDetails = useMemo(
    () => (proforma?.detalles || []).filter((d) => d.requiereSerie),
    [proforma],
  );

  const [series, setSeries] = useState({});
  const [selections, setSelections] = useState({});
  const [filters, setFilters] = useState({});
  const [searchTerms, setSearchTerms] = useState({});
  const [errors, setErrors] = useState({});
  const [loadingSeries, setLoadingSeries] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !proforma) return undefined;

    const serialized = (proforma.detalles || []).filter((d) => d.requiereSerie);
    const initialSelections = {};
    const initialFilters = {};
    const initialSearch = {};
    const initialErrors = {};

    serialized.forEach((d) => {
      initialSelections[d.id] = (d.seriesAsignadas || []).map((s) => s.id);
      initialFilters[d.id] = '';
      initialSearch[d.id] = '';
      initialErrors[d.id] = '';
    });

    setSelections(initialSelections);
    setFilters(initialFilters);
    setSearchTerms(initialSearch);
    setErrors(initialErrors);
    setSeries({});
    setLoadingSeries({});

    serialized.forEach((d) => {
      if (!d.repuestoId) return;
      setLoadingSeries((prev) => ({ ...prev, [d.id]: true }));
      inventarioAPI
        .seriesDisponibles(d.repuestoId)
        .then((res) => setSeries((prev) => ({ ...prev, [d.id]: res.data || [] })))
        .catch((err) => {
          setErrors((prev) => ({
            ...prev,
            [d.id]: err.response?.data?.message || err.message || 'No se pudieron cargar los números de serie',
          }));
        })
        .finally(() => setLoadingSeries((prev) => ({ ...prev, [d.id]: false })));
    });

    return () => {
      setLoadingSeries({});
    };
  }, [isOpen, proforma]);

  const totalRequired = serializedDetails.reduce((sum, d) => sum + d.cantidad, 0);
  const totalSelected = serializedDetails.reduce((sum, d) => sum + (selections[d.id] || []).length, 0);
  const allComplete = serializedDetails.length > 0 && serializedDetails.every((d) => (selections[d.id] || []).length === d.cantidad);

  const toggle = (d, serieId) => {
    const current = selections[d.id] || [];
    if (current.includes(serieId)) {
      setSelections((prev) => ({ ...prev, [d.id]: current.filter((id) => id !== serieId) }));
      return;
    }
    if (current.length >= d.cantidad) {
      setErrors((prev) => ({
        ...prev,
        [d.id]: `Ya alcanzó la cantidad requerida (${d.cantidad}). Quita una serie para agregar otra.`,
      }));
      return;
    }
    setSelections((prev) => ({ ...prev, [d.id]: [...current, serieId] }));
    setErrors((prev) => ({ ...prev, [d.id]: '' }));
  };

  const handleSearch = async (d) => {
    const term = (searchTerms[d.id] || '').trim();
    if (!term) return;

    setErrors((prev) => ({ ...prev, [d.id]: '' }));
    try {
      const res = await inventarioAPI.buscarSerie(term, d.repuestoId);
      const serie = res.data;
      const current = selections[d.id] || [];

      if (current.includes(serie.id)) {
        setErrors((prev) => ({ ...prev, [d.id]: `El número ${serie.numeroSerie} ya está seleccionado.` }));
        return;
      }
      if (current.length >= d.cantidad) {
        setErrors((prev) => ({ ...prev, [d.id]: `Ya alcanzó la cantidad requerida (${d.cantidad}). Quita una serie para agregar otra.` }));
        return;
      }

      setSelections((prev) => ({ ...prev, [d.id]: [...current, serie.id] }));
      setSearchTerms((prev) => ({ ...prev, [d.id]: '' }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [d.id]: err.response?.data?.message || err.message || 'Serie no encontrada o no disponible',
      }));
    }
  };

  const handleConfirm = async () => {
    if (!allComplete || submitting) return;

    setSubmitting(true);
    try {
      const asignaciones = serializedDetails.map((d) => ({
        proformaItemId: d.id,
        productoId: d.repuestoId,
        serieIds: selections[d.id] || [],
      }));

      const response = await proformasAPI.aprobarConSeries(proforma.id, {
        proformaId: proforma.id,
        asignaciones,
      });

      onSuccess(response.data);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        __form: err.response?.data?.message || err.message || 'No se pudo aprobar la proforma.',
      }));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !proforma) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Asignar números de serie — Proforma #{proforma.numero}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Escanea o busca cada serie y complétalas antes de aprobar. Los números disponibles se cargan automáticamente.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-600 dark:text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-900 dark:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {errors.__form && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errors.__form}</span>
            </div>
          )}

          {serializedDetails.length === 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              Esta proforma no contiene repuestos que requieran número de serie.
            </div>
          )}

          {serializedDetails.map((d) => {
            const selected = selections[d.id] || [];
            const available = series[d.id] || [];
            const filter = filters[d.id] || '';
            const visible = available.filter((s) =>
              (s.numeroSerie || '').toLowerCase().includes(filter.toLowerCase()),
            );
            const complete = selected.length === d.cantidad;
            const itemError = errors[d.id];

            return (
              <div key={d.id} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{d.repuestoNombre || 'Repuesto'}</p>
                      <span className="rounded-md bg-blue-500/10 px-2 py-0.5 font-mono text-xs text-blue-300">
                        #{d.id}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Requiere {d.cantidad} unidad{d.cantidad !== 1 ? 'es' : ''} de serie
                      {d.repuestoId ? ` (repuesto #${d.repuestoId})` : ''}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${complete ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${d.cantidad ? (selected.length / d.cantidad) * 100 : 0}%` }}
                      />
                    </div>
                    <span className={`text-sm font-semibold ${complete ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {selected.length}/{d.cantidad}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
                  <div className="relative flex-1">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      autoFocus={d.id === serializedDetails[0]?.id}
                      value={searchTerms[d.id] || ''}
                      onChange={(e) => setSearchTerms((prev) => ({ ...prev, [d.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearch(d);
                        }
                      }}
                      placeholder="Escanea o escribe el número de serie y presiona Enter"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSearch(d)}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
                    disabled={!(searchTerms[d.id] || '').trim()}
                  >
                    Buscar
                  </button>
                </div>

                {itemError && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{itemError}</span>
                  </div>
                )}

                {selected.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selected.map((id) => {
                      const serie = available.find((s) => s.id === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-sm font-mono text-emerald-200"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {serie?.numeroSerie || `#${id}`}
                          <button
                            type="button"
                            onClick={() => toggle(d, id)}
                            className="text-emerald-700 dark:text-emerald-400/70 hover:text-slate-900 dark:text-white"
                            aria-label="Quitar serie"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Series disponibles
                    </p>
                    <input
                      value={filter}
                      onChange={(e) => setFilters((prev) => ({ ...prev, [d.id]: e.target.value }))}
                      placeholder="Filtrar por número de serie"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white placeholder-slate-500 outline-none focus:border-blue-500 md:w-56"
                    />
                  </div>

                  {loadingSeries[d.id] && (
                    <div className="flex items-center gap-2 py-3 text-sm text-slate-600 dark:text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Cargando series...
                    </div>
                  )}

                  {!loadingSeries[d.id] && visible.length === 0 && (
                    <p className="py-3 text-sm text-slate-500">
                      No hay series disponibles para este producto.
                    </p>
                  )}

                  {!loadingSeries[d.id] && visible.length > 0 && (
                    <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      {visible.map((s) => {
                        const isSelected = selected.includes(s.id);
                        const disabled = !isSelected && selected.length >= d.cantidad;
                        return (
                          <label
                            key={s.id}
                            className={`flex cursor-pointer items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-3 py-2 text-sm last:border-b-0 ${
                              isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-800/60'
                            } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                          >
                            <span className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={disabled}
                                onChange={() => toggle(d, s.id)}
                                className="h-4 w-4 rounded border-slate-600 bg-slate-100 dark:bg-slate-800 text-emerald-500 focus:ring-emerald-500"
                              />
                              <span className="font-mono text-slate-900 dark:text-white">{s.numeroSerie}</span>
                            </span>
                            <span className="text-xs text-slate-500">{formatoFecha(s.fechaIngreso)}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div className="text-sm text-slate-600 dark:text-slate-300">
            <span className={totalSelected === totalRequired ? 'font-semibold text-emerald-400' : 'font-semibold text-amber-300'}>
              {totalSelected}/{totalRequired}
            </span>{' '}
            series asignadas
            <span className="mx-2 text-slate-600">|</span>
            Faltan {Math.max(0, totalRequired - totalSelected)} para completar
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!allComplete || submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Aprobando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar Asignación y Aprobar Proforma
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}