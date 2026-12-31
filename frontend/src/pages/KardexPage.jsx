import React, { useEffect, useState, useMemo } from 'react';
import api from '../services/api';

export default function KardexPage() {
  const [movs, setMovs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imei, setImei] = useState('');
  const [tomaOpen, setTomaOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/kardex');
        setMovs(res.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (!imei.trim()) return movs;
    const q = imei.trim().toLowerCase();
    return movs.filter(m => (m.seriesImeis || '').toLowerCase().includes(q));
  }, [movs, imei]);

  const kpi = useMemo(() => {
    let entradasU = 0, entradasV = 0, salidasU = 0, salidasV = 0, ajustes = 0;
    for (const m of filtered) {
      const t = (m.tipoMovimiento || '').toUpperCase();
      const c = Number(m.cantidad || 0);
      const v = Number(m.costoUnitario || 0) * c;
      if (t.includes('ENTRADA') || t.includes('COMPRA')) { entradasU += c; entradasV += v; }
      else if (t.includes('SALIDA') || t.includes('VENTA')) { salidasU += c; salidasV += v; }
      else { ajustes += 1; }
    }
    return { entradasU, entradasV, salidasU, salidasV, ajustes };
  }, [filtered]);

  const exportCsv = () => {
    const rows = [['Fecha','Producto','Movimiento','Doc Ref','Cant','Stock Ant','Stock Nuevo','Costo Unitario','Valor Total','IMEI/Serie']];
    for (const m of filtered) {
      rows.push([
        m.fecha, `${m.producto?.codigo || ''} ${m.producto?.nombre || ''}`, m.tipoMovimiento, m.documentoReferencia,
        m.cantidad, m.stockAnterior, m.stockNuevo, m.costoUnitario, (Number(m.costoUnitario||0)*Number(m.cantidad||0)).toFixed(2), m.seriesImeis || ''
      ]);
    }
    const csv = '\uFEFF' + rows.map(r => r.map(x => `"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'kardex.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen pt-3 pb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold">Kardex y Auditoría de Inventario</h1>
        <div className="flex gap-2 flex-wrap">
          <input value={imei} onChange={e=>setImei(e.target.value)} placeholder="Buscar IMEI/Serie..." className="bg-white dark:bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm" />
          <button onClick={exportCsv} className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-sm">📊 Exportar Excel (CSV)</button>
          <button onClick={()=>window.open('/api/kardex/pdf','_blank')} className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">🖨️ Imprimir Kardex PDF</button>
          <button onClick={()=>setTomaOpen(true)} className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-sm">📦 Toma Física Rápida</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-600 dark:text-slate-400">Total Entradas</div>
          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{kpi.entradasU} uds · ${kpi.entradasV.toFixed(2)}</div>
        </div>
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-600 dark:text-slate-400">Total Salidas</div>
          <div className="text-lg font-bold text-rose-700 dark:text-rose-400">{kpi.salidasU} uds · ${kpi.salidasV.toFixed(2)}</div>
        </div>
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-600 dark:text-slate-400">Ajustes Realizados</div>
          <div className="text-lg font-bold text-amber-700 dark:text-amber-400">{kpi.ajustes}</div>
        </div>
      </div>

      {loading ? <p>Cargando...</p> : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
              <tr>
                <th className="px-3 py-2 text-left">Fecha</th>
                <th className="px-3 py-2 text-left">Producto</th>
                <th className="px-3 py-2 text-left">Movimiento</th>
                <th className="px-3 py-2 text-left">Doc Ref</th>
                <th className="px-3 py-2 text-right">Cant</th>
                <th className="px-3 py-2 text-center">Stock Ant→Nuevo</th>
                <th className="px-3 py-2 text-left">IMEI/Serie</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="7" className="px-3 py-10 text-center text-slate-600 dark:text-slate-400">Sin movimientos</td></tr>
              ) : filtered.map(m => (
                <tr key={m.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{m.fecha}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{m.producto?.codigo} {m.producto?.nombre}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{m.tipoMovimiento}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{m.documentoReferencia}</td>
                  <td className="px-3 py-2 text-right">{m.cantidad}</td>
                  <td className="px-3 py-2 text-center">{m.stockAnterior} → {m.stockNuevo}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{m.seriesImeis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tomaOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Toma Física Rápida</h2>
              <button onClick={()=>setTomaOpen(false)} className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Cerrar</button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">Escanea códigos SOP o IMEIs físicos. Comparación en vivo disponible con integración backend.</p>
            <input autoFocus placeholder="Escanear código..." className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-600 rounded px-2 py-1.5 text-sm" />
          </div>
        </div>
      )}
    </div>
  );
}
