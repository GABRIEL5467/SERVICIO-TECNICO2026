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
  { tipo: 'resumen-tributario', label: 'Resumen Tributario', subtitle: 'IVA y retenciones por periodo' },
  { tipo: 'libro-ventas', label: 'Libro de Ventas', subtitle: 'Facturas de venta emitidas' },
  { tipo: 'libro-compras', label: 'Libro de Compras', subtitle: 'Facturas de compra recibidas' },
  { tipo: 'retenciones', label: 'Retenciones', subtitle: 'Comprobantes de retención emitidos' },
];

export default function ReportesFinancierosPage() {
  const { theme } = useTheme();
  const [reporte, setReporte] = useState('estado-resultados');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const hoy = new Date().toISOString().slice(0, 10);
  const mesInicio = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  useEffect(() => {
    setDesde(mesInicio);
    setHasta(hoy);
    fetchReporte();
  }, []);

  const fetchReporte = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await contabilidadAPI.reporte(reporte, desde, hasta);
      setData(res.data || {});
    } catch (e) {
      setError(e.response && e.response.data && e.response.data.error ? e.response.data.error : 'Error cargando reporte');
    }
    finally { setLoading(false); }
  };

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

  const rows = (data && data.detalle) || [];
  const totalDebe = rows.reduce((s, r) => s + (Number(r.debe || r.valorDebe || 0)), 0);
  const totalHaber = rows.reduce((s, r) => s + (Number(r.haber || r.valorHaber || 0)), 0);

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">REPORTES FINANCIEROS</span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">{REPORTES.find(r => r.tipo === reporte)?.label || reporte}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{REPORTES.find(r => r.tipo === reporte)?.subtitle || ''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePdf} disabled={loading || !data} className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50">
            📄 Descargar PDF
          </button>
          <button onClick={handleAtsXml} className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-sm dark:bg-emerald-700 dark:hover:bg-emerald-600">
            📥 Descargar XML ATS (SRI)
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Reporte</label>
          <select value={reporte} onChange={e => { setReporte(e.target.value); fetchReporte(); }} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none">
            {REPORTES.map(r => <option key={r.tipo} value={r.tipo}>{r.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs text-slate-400 mb-1">Desde</label>
          <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs text-slate-400 mb-1">Hasta</label>
          <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Desde {desde || '—'} hasta {hasta || '—'}</div>
          {data && data.resumen && (
            <div className="flex gap-4 text-sm text-slate-700 dark:text-slate-300">
              {Object.entries(data.resumen).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1">{k}: <span className="font-mono font-bold">{fmt(v)}</span></span>
              ))}
            </div>
          )}
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              {rows.length > 0 ? (
                Object.keys(rows[0]).map(k => (
                  <th key={k} className="px-3 py-2 text-slate-400 font-medium text-xs">{k.replace(/([A-Z])/g, ' $1').toUpperCase()}</th>
                ))
              ) : (
                <th className="px-3 py-2 text-slate-400 font-medium text-xs">Detalle</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Cargando…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Sin datos para los filtros seleccionados.</td></tr>
            ) : (
              rows.map((row, i) => (
                <tr key={i} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5">
                  {Object.values(row).map((v, j) => (
                    <td key={j} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                      {typeof v === 'number' ? fmt(v) : v === null || v === undefined ? '—' : v}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold">
                <td colSpan={2} className="px-3 py-2 text-slate-700 dark:text-slate-300">Totales</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(totalDebe)}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(totalHaber)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {data && data.resumen && Object.keys(data.resumen).length === 0 && !data.detalle && (
        <div className="mt-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 text-center text-slate-500 dark:text-slate-400 text-sm">
          No hay información disponible para este reporte en el periodo seleccionado.
        </div>
      )}
    </div>
  );
}
