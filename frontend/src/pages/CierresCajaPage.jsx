import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Calculator, Search, Wallet } from 'lucide-react';
import { carteraAPI } from '../services/api';
import { fetchPdfBlob } from '../utils/pdfDownloader';
import { viewPdf } from '../hooks/usePdf';

const fmt = (valor) => {
  const numero = Number(valor || 0);
  return `${numero < 0 ? '-' : ''}$${Math.abs(numero).toFixed(2)}`;
};

const fechaLabel = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return String(iso);
  }
};

const normalizar = (valor) =>
  String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const diferenciaBadge = (valor) => {
  const diferencia = Number(valor) || 0;

  if (diferencia === 0) {
    return {
      label: '• Cuadrado ($0.00)',
      className:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    };
  }

  if (diferencia > 0) {
    return {
      label: `+${fmt(diferencia)} Sobrante`,
      className:
        'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    };
  }

  return {
    label: `-${fmt(Math.abs(diferencia))} Faltante`,
    className:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  };
};

export default function CierresCajaPage() {
  const [cierres, setCierres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [abriendoPdf, setAbriendoPdf] = useState(null);
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const r = await carteraAPI.cierres();
        const lista = Array.isArray(r?.data)
          ? r.data
          : Array.isArray(r?.data?.cierres)
            ? r.data.cierres
            : [];
        if (mounted) setCierres(lista);
      } catch (e) {
        if (mounted)
          setError(
            e?.response?.data?.message ||
              e?.message ||
              'No se pudieron cargar los cierres de caja',
          );
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const abrirPdf = async (cierre) => {
    setAbriendoPdf(cierre?.id ?? null);
    try {
      const { blob } = await fetchPdfBlob(
        carteraAPI.corteCajaPdf(
          cierre?.fechaCierre,
          cierre?.efectivoContado ?? '0.00',
          cierre?.observaciones || '',
        ),
      );
      if (!viewPdf(blob)) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cierre-caja-${cierre?.fechaCierre || 'sin-fecha'}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      alert(e?.message || 'No se pudo abrir el PDF del cierre');
    } finally {
      setAbriendoPdf(null);
    }
  };

  const cierresFiltrados = useMemo(() => {
    const termino = normalizar(filtro.trim());
    if (!termino) return cierres;

    return cierres.filter((cierre) => {
      const fecha = normalizar(
        `${cierre?.fechaCierre || ''} ${fechaLabel(cierre?.fechaCierre)}`,
      );
      return (
        fecha.includes(termino) ||
        normalizar(cierre?.usuarioCierre).includes(termino)
      );
    });
  }, [cierres, filtro]);

  const efectivoContadoAcumulado = cierres.reduce(
    (total, cierre) => total + (Number(cierre?.efectivoContado) || 0),
    0,
  );

  const diferenciaNeta = cierres.reduce(
    (total, cierre) => total + (Number(cierre?.diferencia) || 0),
    0,
  );

  const diferenciaClase =
    diferenciaNeta === 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : diferenciaNeta > 0
        ? 'text-sky-600 dark:text-sky-400'
        : 'text-rose-600 dark:text-rose-400';

  if (loading) {
    return (
      <div className="bg-slate-50 px-5 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        Cargando cierres de caja...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-50 px-5 py-6 text-rose-700 dark:bg-slate-950 dark:text-rose-400">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 px-5 pb-6 pt-3 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800 dark:border-emerald-900/60 dark:from-emerald-950/70 dark:via-slate-900 dark:to-sky-950/70 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
              <span className="text-sky-700 dark:text-sky-300">
                TESORERÍA Y ARQUEO
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Cierres de Caja Guardados
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Historial auditado de arqueos diarios, diferencias de efectivo y
              respaldos PDF.
            </p>
          </div>

          <Link
            to="/corte-caja"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 transition-colors hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            + Nuevo Corte de Caja
          </Link>
        </header>

        <section className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Cierres Registrados
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {cierres.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Cierres guardados en el historial
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                <Calculator className="h-4 w-4" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Efectivo Contado Acumulado
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                  {fmt(efectivoContadoAcumulado)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Suma del efectivo contado en todos los cierres
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Diferencia Neta Acumulada
                </p>
                <p
                  className={`mt-2 text-2xl font-bold tracking-tight ${diferenciaClase}`}
                >
                  {fmt(diferenciaNeta)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Suma de las diferencias de los cierres
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Filtrar por fecha o usuario..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filtro.trim()
                ? `${cierresFiltrados.length} de ${cierres.length} cierres`
                : `${cierres.length} cierres registrados`}
            </p>
          </div>

          {cierres.length === 0 ? (
            <div className="p-8 text-center text-slate-600 dark:text-slate-400">
              No hay cierres guardados.
            </div>
          ) : cierresFiltrados.length === 0 ? (
            <div className="p-8 text-center text-slate-600 dark:text-slate-400">
              No hay cierres que coincidan con el filtro.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold">
                      Fecha
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold">
                      Usuario
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Efectivo Esperado
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Efectivo Contado
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Diferencia
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold">
                      Observación
                    </th>
                    <th className="px-3 py-2.5 text-center font-semibold">
                      PDF
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cierresFiltrados.map((cierre, idx) => {
                    const badge = diferenciaBadge(cierre?.diferencia);

                    return (
                      <tr
                        key={cierre?.id ?? idx}
                        className="border-t border-slate-200 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3 py-2.5 text-slate-800 dark:text-slate-100">
                          {fechaLabel(cierre?.fechaCierre)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-800 dark:text-slate-100">
                          {cierre?.usuarioCierre || '-'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                          {fmt(cierre?.efectivoSistema)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                          {fmt(cierre?.efectivoContado)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td
                          className="max-w-[280px] truncate px-3 py-2.5 text-slate-600 dark:text-slate-300"
                          title={cierre?.observaciones || '-'}
                        >
                          {cierre?.observaciones || '-'}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            onClick={() => abrirPdf(cierre)}
                            disabled={abriendoPdf === (cierre?.id ?? null)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            🖨️ PDF Cierre
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}