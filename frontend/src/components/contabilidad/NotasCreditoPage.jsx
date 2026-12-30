import React, { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { notasCreditoAPI, facturaAPI } from '../../services/api';

export default function NotasCreditoPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const bg = isDark ? 'bg-gray-900 text-gray-100' : 'bg-white text-gray-900';
  const panel = isDark ? 'bg-gray-800 text-gray-100 border-gray-700' : 'bg-white text-gray-900 border-gray-200';
  const input = isDark ? 'bg-gray-700 text-gray-100 border-gray-600 focus:ring-blue-500 focus:border-blue-500' : 'bg-white text-gray-900 border-gray-300 focus:ring-blue-500 focus:border-blue-500';
  const btn = isDark ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white';
  const btnDanger = isDark ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-red-600 hover:bg-red-700 text-white';
  const btnSecondary = isDark ? 'bg-gray-600 hover:bg-gray-500 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-900';
  const tableHead = isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600';
  const row = isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const textMuted = isDark ? 'text-gray-400' : 'text-gray-500';
  const modalBackdrop = isDark ? 'bg-black/60' : 'bg-black/40';
  const modalPanel = isDark ? 'bg-gray-800 text-gray-100 border-gray-600' : 'bg-white text-gray-900 border-gray-300';

  const [notas, setNotas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [emitLoading, setEmitLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(null);
  const [selectedForPdf, setSelectedForPdf] = useState(null);

  const [form, setForm] = useState({
    facturaId: '',
    motivo: '',
    reingresaInventario: true,
    subtotal15: '0',
    subtotal0: '0',
    valorIva15: '0',
    total: '0',
    items: [{ productoId: '', codigoProducto: '', descripcion: '', cantidad: 1, precioUnitario: '0', tarifaIva: '15.00', seriesImeisDevueltos: '' }],
  });

  const [facturas, setFacturas] = useState([]);

  useEffect(() => {
    cargarNotas();
    cargarFacturas();
  }, []);

  const cargarNotas = async () => {
    setLoading(true);
    try {
      const res = await notasCreditoAPI.listar();
      setNotas(res.data || []);
    } catch (e) {
      setError('Error cargando notas de crédito');
    } finally { setLoading(false); }
  };

  const cargarFacturas = async () => {
    try {
      const res = await facturaAPI.listar();
      setFacturas(res.data || []);
    } catch (e) { /* ignore */ }
  };

  const fmtMoneda = (v) => {
    const n = parseFloat(v || 0);
    return isNaN(n) ? '0.00' : n.toFixed(2);
  };

  const abrirEmision = () => {
    setForm({
      facturaId: '', motivo: '', reingresaInventario: true,
      subtotal15: '0', subtotal0: '0', valorIva15: '0', total: '0',
      items: [{ productoId: '', codigoProducto: '', descripcion: '', cantidad: 1, precioUnitario: '0', tarifaIva: '15.00', seriesImeisDevueltos: '' }],
    });
    setModalOpen(true);
  };

  const cerrarModal = () => setModalOpen(false);

  const onItemChange = (idx, field, value) => {
    const items = [...form.items];
    items[idx][field] = value;
    recalcular(items);
    setForm({ ...form, items });
  };

  const recalcular = (items) => {
    let s15 = 0, s0 = 0, iv15 = 0, tot = 0;
    items.forEach(it => {
      const cant = parseInt(it.cantidad || '0') || 0;
      const pu = parseFloat(it.precioUnitario || '0') || 0;
      const sub = cant * pu;
      const tarifa = parseFloat(it.tarifaIva || '0') || 0;
      if (tarifa > 0) { s15 += sub; iv15 += sub * (tarifa / 100); } else { s0 += sub; }
      tot += sub + (tarifa > 0 ? sub * (tarifa / 100) : 0);
    });
    setForm(prev => ({
      ...prev,
      subtotal15: s15.toFixed(2),
      subtotal0: s0.toFixed(2),
      valorIva15: iv15.toFixed(2),
      total: tot.toFixed(2),
      items,
    }));
  };

  const agregarItem = () => {
    const items = [...form.items, { productoId: '', codigoProducto: '', descripcion: '', cantidad: 1, precioUnitario: '0', tarifaIva: '15.00', seriesImeisDevueltos: '' }];
    setForm({ ...form, items });
  };

  const removerItem = (idx) => {
    if (form.items.length <= 1) return;
    const items = form.items.filter((_, i) => i !== idx);
    recalcular(items);
    setForm({ ...form, items });
  };

  const emitir = async () => {
    const payload = {
      facturaId: parseInt(form.facturaId),
      motivo: form.motivo,
      reingresaInventario: form.reingresaInventario,
      subtotal15: parseFloat(form.subtotal15) || 0,
      subtotal0: parseFloat(form.subtotal0) || 0,
      valorIva15: parseFloat(form.valorIva15) || 0,
      total: parseFloat(form.total) || 0,
      items: form.items.map(it => ({
        productoId: it.productoId ? parseInt(it.productoId) : null,
        codigoProducto: it.codigoProducto,
        descripcion: it.descripcion,
        cantidad: parseInt(it.cantidad) || 0,
        precioUnitario: parseFloat(it.precioUnitario) || 0,
        tarifaIva: parseFloat(it.tarifaIva) || 0,
        subtotal: parseFloat(it.subtotal) || 0,
        seriesImeisDevueltos: it.seriesImeisDevueltos,
      })),
    };
    setEmitLoading(true);
    setError(null);
    try {
      await notasCreditoAPI.emitir(payload);
      setSaved('Nota de crédito emitida correctamente');
      cargarNotas();
      cerrarModal();
    } catch (err) {
      setError(err.response?.data?.error || 'Error emitiendo nota de crédito');
    } finally { setEmitLoading(false); }
  };

  const descargarPdf = async (id) => {
    setPdfLoading(id);
    try {
      const res = await notasCreditoAPI.pdf(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `nota-credito-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Error descargando PDF');
    } finally { setPdfLoading(null); }
  };

  const anular = async (id) => {
    if (!window.confirm('¿Anular esta nota de crédito?')) return;
    try {
      await notasCreditoAPI.anular(id, 'admin');
      setSaved('Nota de crédito anulada');
      cargarNotas();
    } catch (err) {
      setError(err.response?.data?.error || 'Error anulando nota de crédito');
    }
  };

  return (
    <div className={`min-h-screen ${bg} p-4 md:p-6`}>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold">Notas de Crédito Electrónicas (SRI tipo 04)</h1>
            <p className={`${textMuted} text-sm`}>Emisión, listado, descarga de PDF (estilo RIDE) y anulación de notas de crédito.</p>
          </div>
          <button onClick={abrirEmision} className={btn} disabled={emitLoading}>
            {emitLoading ? 'Procesando...' : '+ Emitir Nota de Crédito'}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded border border-red-500 bg-red-500/10 text-red-400 text-sm">{error}</div>
        )}
        {saved && (
          <div className="mb-4 p-3 rounded border border-green-500 bg-green-500/10 text-green-400 text-sm">{saved}</div>
        )}

        <div className={`${panel} border rounded-lg p-5`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="p-2 text-left">Número</th>
                  <th className="p-2 text-left">Fecha</th>
                  <th className="p-2 text-left">Factura</th>
                  <th className="p-2 text-left">Motivo</th>
                  <th className="p-2 text-right">Total</th>
                  <th className="p-2 text-center">Estado</th>
                  <th className="p-2 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" className="p-4 text-center">{textMuted}>Cargando...</td></tr>
                ) : notas.length === 0 ? (
                  <tr><td colSpan="7" className="p-4 text-center">{textMuted}>No hay notas de crédito registradas.</td></tr>
                ) : (
                  notas.map(n => (
                    <tr key={n.id} className={row}>
                      <td className="p-2 font-mono">{n.numeroFormateado || n.numeroNotaCredito}</td>
                      <td className="p-2">{n.fechaEmision ? n.fechaEmision.slice(0,16) : '—'}</td>
                      <td className="p-2">{n.facturaModificada?.numeroFacturaCompleto || '—'}</td>
                      <td className="p-2">{n.motivo}</td>
                      <td className="p-2 text-right font-mono">${fmtMoneda(n.total)}</td>
                      <td className="p-2 text-center"><span className={`px-2 py-0.5 rounded text-xs ${n.estado === 'ANULADA' ? (isDark ? 'bg-red-900/50 text-red-400' : 'bg-red-100 text-red-700') : (isDark ? 'bg-green-900/50 text-green-400' : 'bg-green-100 text-green-700')}`}>{n.estado}</span></td>
                      <td className="p-2 text-center">
                        <button onClick={() => descargarPdf(n.id)} disabled={pdfLoading === n.id} className={btnSecondary} title="PDF">
                          {pdfLoading === n.id ? '...' : 'PDF'}
                        </button>
                        <button onClick={() => anular(n.id)} disabled={n.estado === 'ANULADA'} className={`ml-1 ${btnDanger} text-xs px-2 py-1`} title="Anular">
                          Anular
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {modalOpen && (
          <div className={`${modalBackdrop} fixed inset-0 z-50 flex items-center justify-center p-4`} onClick={cerrarModal}>
            <div className={`${modalPanel} border rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto`} onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">Emitir Nota de Crédito</h2>
                <button onClick={cerrarModal} className={`${btnSecondary} px-3 py-1 text-sm rounded`}>Cerrar</button>
              </div>

              <form onSubmit={e => e.preventDefault()} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">{isDark ? 'text-gray-300' : 'text-gray-700'}>Factura origen</label>
                    <select value={form.facturaId} onChange={e => setForm({...form, facturaId: e.target.value})} className={`w-full ${input} p-2 rounded text-sm`}>
                      <option value="">Seleccionar factura</option>
                      {facturas.map(f => (
                        <option key={f.id} value={f.id}>{f.numeroFacturaCompleto || `Factura #${f.id}`} - ${fmtMoneda(f.total || 0)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{isDark ? 'text-gray-300' : 'text-gray-700'}>Motivo</label>
                    <input value={form.motivo} onChange={e => setForm({...form, motivo: e.target.value})} placeholder="Ej: Devolución por garantía" className={`w-full ${input} p-2 rounded text-sm`} />
                  </div>
                  <div className="md:col-span-2 flex items-center gap-2">
                    <input type="checkbox" checked={form.reingresaInventario} onChange={e => setForm({...form, reingresaInventario: e.target.checked})} className="rounded" />
                    <label className="text-sm">{isDark ? 'text-gray-300' : 'text-gray-700'}>Reingresar al inventario</label>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h3 className="text-sm font-semibold mb-3">{isDark ? 'text-gray-300' : 'text-gray-700'}>Ítems devueltos</h3>
                  <div className="space-y-2">
                    {form.items.map((it, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end">
                        <input value={it.codigoProducto} onChange={e => onItemChange(idx, 'codigoProducto', e.target.value)} placeholder="Código producto" className={input} />
                        <input value={it.descripcion} onChange={e => onItemChange(idx, 'descripcion', e.target.value)} placeholder="Descripción" className={input} />
                        <input type="number" value={it.cantidad} onChange={e => onItemChange(idx, 'cantidad', e.target.value)} placeholder="Cant." className={input} />
                        <input type="number" step="0.01" value={it.precioUnitario} onChange={e => onItemChange(idx, 'precioUnitario', e.target.value)} placeholder="Precio unit." className={input} />
                        <select value={it.tarifaIva} onChange={e => onItemChange(idx, 'tarifaIva', e.target.value)} className={input}>
                          <option value="0">0%</option>
                          <option value="15">15%</option>
                        </select>
                        <button type="button" onClick={() => removerItem(idx)} disabled={form.items.length <= 1} className={`p-1.5 rounded ${isDark ? 'bg-red-900/50 text-red-400 hover:bg-red-800' : 'bg-red-100 text-red-700 hover:bg-red-200'}`} title="Eliminar">×</button>
                      </div>
                    ))}
                    <div className="md:col-span-6 pt-1">
                      <button type="button" onClick={agregarItem} className={`${btnSecondary} text-xs px-2 py-1 rounded`}>+ Agregar ítem</button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t">
                  <div>
                    <label className="block text-xs font-medium mb-1">{isDark ? 'text-gray-400' : 'text-gray-500'} Subtotal 15%</label>
                    <input readOnly value={form.subtotal15} className={`w-full ${input} p-2 rounded text-sm text-right`} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{isDark ? 'text-gray-400' : 'text-gray-500'} Subtotal 0%</label>
                    <input readOnly value={form.subtotal0} className={`w-full ${input} p-2 rounded text-sm text-right`} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{isDark ? 'text-gray-400' : 'text-gray-500'} IVA 15%</label>
                    <input readOnly value={form.valorIva15} className={`w-full ${input} p-2 rounded text-sm text-right`} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{isDark ? 'text-gray-400' : 'text-gray-500'} Total</label>
                    <input readOnly value={form.total} className={`w-full ${input} p-2 rounded text-sm text-right font-bold`} />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button type="button" onClick={cerrarModal} className={btnSecondary} disabled={emitLoading}>Cancelar</button>
                  <button type="button" onClick={emitir} className={btn} disabled={emitLoading}>{emitLoading ? 'Emitiendo...' : 'Emitir Nota de Crédito'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
