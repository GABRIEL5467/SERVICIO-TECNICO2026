import React, { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { contabilidadAPI } from '../../services/api';
import api from '../../services/api';

const REPORTES = [
  { tipo: 'estado-resultados', label: 'Estado de Resultados', subtitle: 'Ingresos, costos y gastos por periodo' },
  { tipo: 'balance-general', label: 'Balance General', subtitle: 'Activo, pasivo y patrimonio' },
  { tipo: 'balance-comprobacion', label: 'Balance de Comprobación', subtitle: 'Saldos de cuentas del plan contable' },
  { tipo: 'libro-diario', label: 'Libro Diario', subtitle: 'Asientos contables cronológicos' },
  { tipo: 'libro-mayor', label: 'Libro Mayor', subtitle: 'Movimientos por cuenta contable' },
  { tipo: 'resumen-tributario', label: 'Resumen Tributario IVA', subtitle: 'IVA y retenciones por periodo' },
  { tipo: 'libro-ventas', label: 'Libro de Ventas', subtitle: 'Facturas de venta emitidas' },
  { tipo: 'libro-compras', label: 'Libro de Compras', subtitle: 'Facturas de compra recibidas' },
  { tipo: 'retenciones', label: 'Retenciones', subtitle: 'Comprobantes de retención emitidas' },
];

const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const labelCol = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

export default function ReportesFinancierosPage() {
  const { theme } = useTheme();
  const [reporte, setReporte] = useState('estado-resultados');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const hoy = new Date();
  const mesInicio = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);

  useEffect(() => {
    const d = isoDate(mesInicio);
    const h = isoDate(hoy);
    setDesde(d);
    setHasta(h);
    fetchReporte('estado-resultados', d, h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchReporte = async (tipo, desdeF, hastaF) => {
    setLoading(true);
    setError(null);
    try {
      const res = await contabilidadAPI.reporte(tipo, desdeF, hastaF);
      setData(res.data || {});
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error cargando reporte');
    } finally {
      setLoading(false);
    }
  };

  const cambiarReporte = (t) => {
    setReporte(t);
    fetchReporte(t, desde, hasta);
  };

  const aplicarRango = (d1, d2) => {
    setDesde(isoDate(d1));
    setHasta(isoDate(d2));
    fetchReporte(reporte, isoDate(d1), isoDate(d2));
  };

  const esteMes = () => {
    const n = new Date();
    aplicarRango(new Date(n.getFullYear(), n.getMonth(), 1), n);
  };

  const trimestre = () => {
    const n = new Date();
    aplicarRango(new Date(n.getFullYear(), Math.floor(n.getMonth() / 3) * 3, 1), n);
  };

  const anio2026 = () => aplicarRango(new Date(2026, 0, 1), new Date(2026, 11, 31));

  const handleAtsXml = async () => {
    try {
      const anio = (desde || '').slice(0, 4) || new Date().getFullYear().toString();
      const mes = (desde || '').slice(5, 7) || String(new Date().getMonth() + 1).padStart(2, '0');
      const res = await api.get('/contabilidad/ats/xml', {
        params: { anio, mes },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/xml' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AT${anio}${mes}.xml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error descargando XML ATS:', err);
      setError('Error descargando el XML ATS');
    }
  };

  const handlePdf = async () => {
    try {
      const res = await api.get(`/contabilidad/reportes/${reporte}/pdf`, {
        params: { desde, hasta },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error descargando PDF:', err);
      setError('Error descargando el reporte PDF');
    }
  };

  const fmt = (v) => (Number(v || 0)).toFixed(2);
  const money = (v) => `${Number(v || 0) < 0 ? '-' : ''}$${Math.abs(Number(v || 0)).toFixed(2)}`;

  const payload = data?.data ?? data;
  const tieneFilas = Array.isArray(payload?.filas) || Array.isArray(payload?.cuentas);
  const filas = tieneFilas ? (payload.filas || payload.cuentas || []) : [];
  const esKV = !tieneFilas && payload && typeof payload === 'object'
    && Object.keys(payload).some((k) => !['tipo', 'desde', 'hasta', 'generadoEn'].includes(k));
  const filasTabla = filas.length > 0
    ? filas
    : (esKV ? Object.entries(payload).filter(([k]) => !['tipo', 'desde', 'hasta', 'generadoEn'].includes(k)).map(([concepto, valor]) => ({ concepto, valor })) : []);
  const columnas = filasTabla.length > 0 && filasTabla[0] && typeof filasTabla[0] === 'object'
    ? Object.keys(filasTabla[0]).filter((k) => k !== 'movimientos')
    : ['concepto', 'valor'];
  const tieneMovimientos = filasTabla.some((r) => Array.isArray(r?.movimientos));

  const totalDebe = Number(payload?.totalDebe ?? filasTabla.reduce((s, r) => s + Number(r.debe ?? r.valorDebe ?? 0), 0)) || 0;
  const totalHaber = Number(payload?.totalHaber ?? filasTabla.reduce((s, r) => s + Number(r.haber ?? r.valorHaber ?? 0), 0)) || 0;
  const cuadrado = payload?.cuadrado !== undefined ? Boolean(payload.cuadrado) : Math.abs(totalDebe - totalHaber) < 0.01;

  const renderCell = (v) => {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'number') return fmt(v);
    if (typeof v === 'boolean') return v ? 'Sí' : 'No';
    if (Array.isArray(v)) return `${v.length} mov.`;
    if (typeof v === 'object') return '—';
    return String(v);
  };

  const kpi = (label, value, accent, sub, valueCls = 'text-slate-900 dark:text-white') => (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 ${accent} bg-white dark:bg-slate-900 p-4 shadow-sm`}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-xl font-bold font-mono ${valueCls}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
  );

  const k = payload || {};
  let kpis = [];
  if (reporte === 'estado-resultados') {
    kpis = [
      kpi('INGRESOS OPERACIONALES', money(k.ingresos), 'border-t-emerald-500', 'Ingresos del período'),
      kpi('COSTOS DE VENTA', money(k.costos), 'border-t-amber-500', 'Costos del período'),
      kpi('GASTOS OPERATIVOS', money(k.gastos), 'border-t-rose-500', 'Gastos del período'),
      kpi('UTILIDAD / PÉRDIDA NETA', money(k.utilidadNeta), 'border-t-blue-500', k.utilidadNeta >= 0 ? 'Resultado positivo' : 'Resultado negativo', k.utilidadNeta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'),
    ];
  } else if (reporte === 'balance-general') {
    kpis = [
      kpi('TOTAL ACTIVO', money(k.activo), 'border-t-blue-500', 'Grupo 1'),
      kpi('TOTAL PASIVO', money(k.pasivo), 'border-t-amber-500', 'Grupo 2'),
      kpi('TOTAL PATRIMONIO', money(k.patrimonio), 'border-t-purple-500', 'Grupo 3'),
      kpi('CUADRE CONTABLE', k.cuadrado ? '✅ Cuadrado ($0.00)' : `⚠ Diferencia ${money(Math.abs(Number(k.activo || 0) - Number(k.pasivo || 0) - Number(k.patrimonio || 0) - Number(k.resultadoEjercicio || 0)))}`, 'border-t-emerald-500', 'Activo = Pasivo + Patrimonio', k.cuadrado ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'),
    ];
  } else if (reporte === 'resumen-tributario') {
    const retenciones = Number(k.retencionesRentaRecibidas || 0) + Number(k.retencionesIvaRecibidas || 0)
      + Number(k.retencionesRentaEmitidas || 0) + Number(k.retencionesIvaEmitidas || 0);
    kpis = [
      kpi('IVA VENTAS (DÉBITO)', money(k.ivaVentas), 'border-t-emerald-500', 'Crédito fiscal del período'),
      kpi('IVA COMPRAS (CRÉDITO FISCAL)', money(k.ivaComprasCreditoFiscal), 'border-t-indigo-500', 'Deducciones de compras'),
      kpi('RETENCIONES APLICADAS', money(retenciones), 'border-t-amber-500', 'Renta e IVA recibidas/emitidas'),
      kpi('IMPUESTO CAUSADO / CRÉDITO A FAVOR', money(k.ivaNetoAPagar), 'border-t-blue-500', 'IVA neto a pagar'),
    ];
  } else if (reporte === 'libro-ventas' || reporte === 'libro-compras' || reporte === 'retenciones') {
    const totalVentas = Number(k.totalVentas || 0);
    const totalCompras = Number(k.totalCompras || 0);
    const totalRetenido = Number(k.totalRetenido || 0);
    const totalIva = Number(k.totalIva || 0);
    kpis = [
      kpi('IVA VENTAS (DÉBITO)', money(reporte === 'libro-ventas' ? totalIva : 0), 'border-t-emerald-500', 'IVA del libro de ventas'),
      kpi('IVA COMPRAS (CRÉDITO FISCAL)', money(reporte === 'libro-compras' ? totalIva : 0), 'border-t-indigo-500', 'IVA del libro de compras'),
      kpi('RETENCIONES APLICADAS', money(reporte === 'retenciones' ? totalRetenido : 0), 'border-t-amber-500', 'Retenciones del período'),
      kpi('IMPUESTO CAUSADO / CRÉDITO A FAVOR', money(reporte === 'libro-ventas' ? totalVentas : reporte === 'libro-compras' ? totalCompras : 0), 'border-t-blue-500', 'Total del libro'),
    ];
  } else {
    kpis = [
      kpi('TOTAL DEBE', money(totalDebe), 'border-t-sky-500', 'Suma del Debe'),
      kpi('TOTAL HABER', money(totalHaber), 'border-t-indigo-500', 'Suma del Haber'),
      kpi('CUADRE CONTABLE', cuadrado ? '✅ Cuadrado ($0.00)' : `⚠ Diferencia ${money(Math.abs(totalDebe - totalHaber))}`, 'border-t-emerald-500', 'Partida doble', cuadrado ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'),
      kpi('REGISTROS', String(filasTabla.length), 'border-t-purple-500', filasTabla.length === 1 ? 'Registro en el período' : 'Registros en el período'),
    ];
  }

  const current = REPORTES.find((r) => r.tipo === reporte);

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 w-fit">
              REPORTES FINANCIEROS Y TRIBUTARIOS · NIIF / SRI
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{current?.label || reporte}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">{current?.subtitle || ''}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handlePdf} disabled={loading || !data} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2 disabled:opacity-50">
              <span>📄</span> Descargar PDF
            </button>
            <button onClick={handleAtsXml} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2">
              <span>🧾</span> Descargar XML ATS (SRI)
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {kpis.map((kpiCard, i) => <div key={i}>{kpiCard}</div>)}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="flex flex-wrap gap-1.5">
          {REPORTES.map((r) => (
            <button
              key={r.tipo}
              onClick={() => cambiarReporte(r.tipo)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                reporte === r.tipo
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
          <div className="flex items-center gap-1.5">
            <button onClick={esteMes} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap">Este mes</button>
            <button onClick={trimestre} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap">Trimestre</button>
            <button onClick={anio2026} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap">Año 2026</button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Desde {desde || '—'} hasta {hasta || '—'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {current?.label} · {filasTabla.length} {filasTabla.length === 1 ? 'registro' : 'registros'}
          </div>
        </div>
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">Cargando reporte…</div>
        ) : filasTabla.length === 0 && !esKV ? (
          <div className="p-10 text-center">
            <div className="text-4xl">📊</div>
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Sin movimientos contables en este período</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              No se encontraron asientos o partidas para el rango de fechas seleccionado. Ajusta el período o elige otro reporte para consultar información.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  {columnas.map((k) => (
                    <th key={k} className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">{labelCol(k)}</th>
                  ))}
                  {tieneMovimientos && <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">Movs.</th>}
                </tr>
              </thead>
              <tbody>
                {filasTabla.map((row, i) => {
                  const esTotal = Object.keys(row).some((k) => /total|subtotal/i.test(k));
                  return (
                    <tr key={i} className={`border-b border-slate-200 dark:border-slate-700 transition-colors ${esTotal ? 'bg-slate-100/70 dark:bg-slate-800/60' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}>
                      {columnas.map((k) => {
                        const v = row[k];
                        const esMoneda = typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v));
                        return (
                          <td key={k} className={`px-3 py-2 ${esMoneda ? 'font-mono font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                            {renderCell(v)}
                          </td>
                        );
                      })}
                      {tieneMovimientos && (
                        <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">{Array.isArray(row.movimientos) ? row.movimientos.length : 0}</td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              {filas.length > 0 && (
                <tfoot className="border-t border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70">
                  <tr className="font-mono font-bold text-slate-900 dark:text-white">
                    <td colSpan={columnas.length + (tieneMovimientos ? 1 : 0)} className="px-3 py-2">
                      Totales: Debe {money(totalDebe)} · Haber {money(totalHaber)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
