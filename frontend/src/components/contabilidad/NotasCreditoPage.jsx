import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, DollarSign, Ban } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { notasCreditoAPI, facturaAPI } from '../../services/api';

export default function NotasCreditoPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const bg = isDark ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const panel = isDark ? 'bg-slate-100 dark:bg-slate-800 text-slate-100 border-slate-200 dark:border-slate-700' : 'bg-white text-slate-900 border-slate-200';
  const input = isDark ? 'bg-white dark:bg-slate-900 border-slate-600 text-slate-100 focus:ring-emerald-500 focus:border-emerald-500' : 'bg-white border-slate-300 text-slate-900 focus:ring-emerald-500 focus:border-emerald-500';
  const btnSecondary = isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900';
  const tableHead = isDark ? 'bg-slate-100/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400' : 'bg-slate-100 text-slate-500';
  const row = isDark ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800' : 'bg-white border-slate-200';
  const textMuted = isDark ? 'text-slate-600 dark:text-slate-400' : 'text-slate-500';
  const modalBackdrop = isDark ? 'bg-black/60' : 'bg-black/40';
  const modalPanel = isDark ? 'bg-white dark:bg-slate-900 text-slate-100 border-slate-200 dark:border-slate-700/80' : 'bg-white text-slate-900 border-slate-200';

  const [notas, setNotas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [emitLoading, setEmitLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODAS');

  const [form, setForm] = useState({
    facturaId: '',
    motivo: '',
    reingresaInventario: true,
    subtotal15: '0',
    subtotal0: '0',
    valorIva15: '0',
    total: '0',
    items: [],
  });

  const [facturas, setFacturas] = useState([]);
  const [facturaSel, setFacturaSel] = useState(null);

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
      setError(e.response?.data?.message || JSON.stringify(e.response?.data) || e.message || 'Error cargando notas de crédito');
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

  const fmtFecha = (v) => {
    if (!v) return '—';
    const s = String(v).replace('T', ' ').slice(0, 16);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
    if (!m) return s;
    return `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}`;
  };

  const facturaLabel = (n) => {
    const v = n.facturaModificada;
    if (typeof v === 'string' && v && v !== '-') return v;
    if (v && typeof v === 'object') return v.numeroFactura || v.numeroFacturaCompleto || '—';
    return n.numeroFacturaModificada || n.facturaNumero || '—';
  };

  const notasActivas = notas.filter((n) => n.estado !== 'ANULADA');
  const notasAnuladas = notas.filter((n) => n.estado === 'ANULADA');
  const montoAcreditado = notasActivas.reduce((acc, n) => acc + (parseFloat(n.total) || 0), 0);

  const notasFiltradas = notas.filter((n) => {
    if (filtroEstado === 'ACTIVAS' && n.estado === 'ANULADA') return false;
    if (filtroEstado === 'ANULADAS' && n.estado !== 'ANULADA') return false;
    const q = buscar.trim().toLowerCase();
    if (!q) return true;
    return (
      `${n.numeroFormateado || n.numeroNotaCredito || ''}`.toLowerCase().includes(q) ||
      `${facturaLabel(n)}`.toLowerCase().includes(q) ||
      `${n.motivo || ''}`.toLowerCase().includes(q)
    );
  });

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
    return { subtotal15: s15.toFixed(2), subtotal0: s0.toFixed(2), valorIva15: iv15.toFixed(2), total: tot.toFixed(2) };
  };

  const aplicarTotales = (items) => {
    const normalizados = items.map(it => ({
      ...it,
      subtotal: ((parseInt(it.cantidad) || 0) * (parseFloat(it.precioUnitario) || 0)).toFixed(2),
    }));
    const t = recalcular(normalizados);
    setForm(prev => ({ ...prev, ...t, items: normalizados }));
  };

  const abrirEmision = () => {
    setForm({
      facturaId: '', motivo: '', reingresaInventario: true,
      subtotal15: '0', subtotal0: '0', valorIva15: '0', total: '0',
      items: [],
    });
    setFacturaSel(null);
    setModalOpen(true);
  };

  const cerrarModal = () => setModalOpen(false);

  const cargarDetalleFactura = async (facturaId) => {
    try {
      const res = await facturaAPI.obtener(facturaId);
      const f = res.data;
      if (!f) return;
      setFacturaSel(f);

      if (!f.detalles || f.detalles.length === 0) {
        setForm(prev => ({ ...prev, facturaId, items: [], subtotal15: '0', subtotal0: '0', valorIva15: '0', total: '0' }));
        return;
      }

      const items = f.detalles.map(d => ({
        productoId: d.productoId ? d.productoId.toString() : '',
        codigoProducto: d.codigoProducto || '',
        descripcion: d.descripcion || '',
        cantidad: (d.cantidad || 1).toString(),
        precioUnitario: (d.precioUnitarioSinIva || 0).toString(),
        tarifaIva: (d.valorIva && d.valorIva > 0) ? '15.00' : '0.00',
        seriesImeisDevueltos: d.seriesImeisVendidos || '',
        subtotal: ((d.cantidad || 1) * (d.precioUnitarioSinIva || 0)).toFixed(2),
      }));

      const t = recalcular(items);
      setForm(prev => ({
        ...prev,
        facturaId,
        motivo: `Devolución de mercadería por garantía - Factura ${f.numeroFacturaCompleto}`,
        ...t,
        items,
      }));
    } catch (e) {
      setError(e.response?.data?.message || JSON.stringify(e.response?.data) || e.message || 'Error cargando detalle de la factura');
    }
  };

  const onFacturaChange = (e) => {
    const id = e.target.value;
    if (id) {
      setForm(prev => ({ ...prev, facturaId: id }));
      cargarDetalleFactura(id);
    } else {
      setFacturaSel(null);
      setForm(prev => ({
        ...prev,
        facturaId: '', motivo: '', items: [],
        subtotal15: '0', subtotal0: '0', valorIva15: '0', total: '0',
      }));
    }
  };

  const onItemChange = (idx, field, value) => {
    const items = [...form.items];
    items[idx][field] = value;
    aplicarTotales(items);
  };

  const agregarItem = () => {
    const items = [...form.items, { productoId: '', codigoProducto: '', descripcion: '', cantidad: '1', precioUnitario: '0', tarifaIva: '15.00', seriesImeisDevueltos: '', subtotal: '0' }];
    aplicarTotales(items);
  };

  const removerItem = (idx) => {
    if (form.items.length <= 1) return;
    const items = form.items.filter((_, i) => i !== idx);
    aplicarTotales(items);
  };

  const emitir = async () => {
    if (!form.facturaId) {
      setError('Debe seleccionar la factura original a modificar.');
      return;
    }
    if (!form.motivo || !form.motivo.trim()) {
      setError('El motivo de la nota de crédito es obligatorio.');
      return;
    }
    if (!form.items.some(it => (parseInt(it.cantidad) || 0) > 0)) {
      setError('La nota de crédito debe tener al menos un ítem con cantidad mayor a cero.');
      return;
    }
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
        subtotal: (parseInt(it.cantidad) || 0) * (parseFloat(it.precioUnitario) || 0),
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
    setError(null);
    try {
      const res = await notasCreditoAPI.pdf(id);

      if (res.status !== 200) {
        setError('Error descargando PDF: respuesta inválida del servidor');
        return;
      }

      const data = res.data;
      if (!(data instanceof Blob) || data.size <= 100) {
        try {
          const text = await data.text();
          const json = JSON.parse(text);
          setError(json.error || json.message || 'Error descargando PDF');
        } catch (e) {
          setError('Error descargando PDF: contenido inválido');
        }
        return;
      }

      const url = window.URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nota-credito-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Error descargando PDF');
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
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300">
                COMPROBANTES ELECTRÓNICOS · SRI TIPO 04
              </span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Notas de Crédito Electrónicas</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Devoluciones, descuentos posteriores a la venta, reversión contable y descarga de RIDE PDF.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/facturas"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                📄 Ver Facturas
              </Link>
              <button
                onClick={abrirEmision}
                className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-950/25 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                + Emitir Nota de Crédito
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Notas de Crédito Emitidas</span>
              <FileText className="h-4 w-4 shrink-0 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{notasActivas.length}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Comprobantes activos</div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Monto Total Acreditado</span>
              <DollarSign className="h-4 w-4 shrink-0 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">${montoAcreditado.toFixed(2)}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Suma de notas activas</div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Comprobantes Anulados</span>
              <Ban className="h-4 w-4 shrink-0 text-rose-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{notasAnuladas.length}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Notas de crédito anuladas</div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded border border-emerald-500 bg-emerald-500/10 text-emerald-500 text-sm">{error}</div>
        )}
        {saved && (
          <div className="mb-4 p-3 rounded border border-emerald-500 bg-emerald-500/10 text-emerald-500 text-sm">{saved}</div>
        )}

        <div className={`${panel} border rounded-xl p-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
            <input
              type="text"
              placeholder="Buscar por N° Nota de Crédito, Factura o Motivo..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              className="w-full sm:flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <div className="flex shrink-0 gap-1">
              {[
                { key: 'TODAS', label: 'Todas' },
                { key: 'ACTIVAS', label: 'Activas' },
                { key: 'ANULADAS', label: 'Anuladas' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFiltroEstado(f.key)}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    filtroEstado === f.key
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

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
                  <tr><td colSpan="7" className="p-4 text-center"><span className={textMuted}>Cargando...</span></td></tr>
                ) : notas.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-0">
                      <div className="p-8 sm:p-12 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-3xl">🧾</div>
                        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">No hay notas de crédito registradas</h3>
                        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                          Cuando emitas una devolución o descuento sobre una factura autorizada, aparecerá aquí
                        </p>
                        <button
                          type="button"
                          onClick={abrirEmision}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          + Emitir primera Nota de Crédito
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : notasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-0">
                      <div className="p-8 sm:p-12 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-3xl">🔍</div>
                        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">Sin resultados</h3>
                        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                          No se encontraron notas de crédito con el buscador o filtro actual.
                        </p>
                        <button
                          type="button"
                          onClick={() => { setBuscar(''); setFiltroEstado('TODAS'); }}
                          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          Limpiar filtros
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  notasFiltradas.map(n => (
                    <tr key={n.id} className={row}>
                      <td className="p-2 font-mono text-slate-800 dark:text-slate-100">{n.numeroFormateado || n.numeroNotaCredito}</td>
                      <td className="p-2 text-xs whitespace-nowrap">{fmtFecha(n.fechaEmision)}</td>
                      <td className="p-2 text-slate-800 dark:text-slate-100"><span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">{facturaLabel(n)}</span></td>
                      <td className="p-2 text-slate-800 dark:text-slate-100">{n.motivo}</td>
                      <td className="p-2 text-right font-mono">${fmtMoneda(n.total)}</td>
                      <td className="p-2 text-center">
                        {n.estado === 'AUTORIZADA' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Autorizada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            Anulada
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-slate-800 dark:text-slate-100">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button onClick={() => descargarPdf(n.id)} disabled={pdfLoading === n.id} title="PDF RIDE" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70 dark:hover:bg-sky-900/60 transition-colors disabled:opacity-50 disabled:pointer-events-none">
                            {pdfLoading === n.id ? '...' : '🖨️ PDF RIDE'}
                          </button>
                          <button onClick={() => anular(n.id)} disabled={n.estado === 'ANULADA'} title="Anular" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60 dark:hover:bg-rose-900/50 transition-colors disabled:opacity-50 disabled:pointer-events-none">
                            🚫 Anular
                          </button>
                        </div>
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
            <div className={`${modalPanel} border rounded-2xl p-0 w-full max-w-4xl max-h-[95vh] flex flex-col`} onClick={e => e.stopPropagation()}>
              {/* Cabecera del modal */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/80 rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300">
                      COMPROBANTE ELECTRÓNICO SRI · CÓDIGO 04
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-900 dark:text-white mt-1">Emitir Nota de Crédito</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Seleccione la factura autorizada a modificar y confirme los bienes/servicios e IMEIs que reingresan.</p>
                  </div>
                  <button onClick={cerrarModal} className={`${btnSecondary} p-1.5 rounded hover:bg-slate-300 dark:hover:bg-slate-700`}>
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-5 overflow-y-auto max-h-[70vh]">
                {/* ① Documento que se modifica */}
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-900 dark:text-white mb-3 flex items-center gap-1">
                    <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 px-1.5 py-0.5 rounded text-[10px]">①</span>
                    Documento que se modifica
                  </h3>

                  <div className="mb-4">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Factura origen *</label>
                    <select value={form.facturaId} onChange={onFacturaChange} className={`w-full ${input} border rounded-lg px-3 py-2 text-sm`}>
                      <option value="">Seleccionar factura autorizada</option>
                      {facturas.map(f => (
                        <option key={f.id} value={f.id}>{f.numeroFacturaCompleto} — ${f.clienteNombre || '—'} (${'$' + fmtMoneda(f.totalFactura)})</option>
                      ))}
                    </select>
                  </div>

                  {facturaSel && (
                    <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 mb-4">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <span className="block text-slate-500 dark:text-slate-400">Cliente</span>
                          <span className="font-medium">{facturaSel.clienteNombre || '—'}</span>
                        </div>
                        <div>
                          <span className="block text-slate-500 dark:text-slate-400">Cédula / RUC</span>
                          <span className="font-medium">{facturaSel.clienteIdentificacion || '—'}</span>
                        </div>
                        <div>
                          <span className="block text-slate-500 dark:text-slate-400">Fecha de factura original</span>
                          <span className="font-medium">—</span>
                        </div>
                        <div>
                          <span className="block text-slate-500 dark:text-slate-400">Condición de pago</span>
                          <span className={`font-medium ${facturaSel.condicionPago === 'CREDITO' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                            {facturaSel.condicionPago === 'CREDITO' ? 'Crédito — rebajará saldo en Cartera' : 'Contado'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mb-4">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Motivo de la Nota de Crédito *</label>
                    <input value={form.motivo} onChange={e => setForm({...form, motivo: e.target.value})} placeholder="Ej: Devolución de mercadería por garantía" className={`w-full ${input} border rounded-lg px-3 py-2 text-sm`} />
                  </div>

                  <div className="flex items-start gap-2">
                    <input type="checkbox" checked={form.reingresaInventario} onChange={e => setForm({...form, reingresaInventario: e.target.checked})} className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500" />
                    <div>
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">📦 Reingresar productos e IMEIs al inventario (Kardex)</label>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Al marcar, los productos y series IMEI devueltos volverán al stock disponible.</p>
                    </div>
                  </div>
                </div>

                {/* ② Detalle de ítems */}
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-900 dark:text-white mb-3 flex items-center gap-1">
                    <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 px-1.5 py-0.5 rounded text-[10px]">②</span>
                    Detalle de ítems e IMEIs a devolver
                  </h3>

                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      <span className="col-span-5">Descripción</span>
                      <span className="col-span-2 text-right">Cant.</span>
                      <span className="col-span-2 text-right">P. Unitario</span>
                      <span className="col-span-1 text-right">IVA</span>
                      <span className="col-span-1"></span>
                      <span className="col-span-1"></span>
                    </div>
                    {form.items.map((it, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-end border-b border-slate-100 dark:border-slate-800 pb-2">
                        <input value={it.descripcion} onChange={e => onItemChange(idx, 'descripcion', e.target.value)} placeholder="Descripción" className={`col-span-5 ${input} border rounded px-2 py-1 text-xs`} />
                        <input type="number" value={it.cantidad} onChange={e => onItemChange(idx, 'cantidad', e.target.value)} placeholder="Cant." className={`col-span-2 ${input} border rounded px-2 py-1 text-xs text-right`} />
                        <input type="number" step="0.01" value={it.precioUnitario} onChange={e => onItemChange(idx, 'precioUnitario', e.target.value)} placeholder="P. Unitario" className={`col-span-2 ${input} border rounded px-2 py-1 text-xs text-right`} />
                        <select value={String(it.tarifaIva || 15)} onChange={e => onItemChange(idx, 'tarifaIva', e.target.value)} className={`col-span-1 ${input} border rounded px-1 py-1 text-xs`}>
                          <option value="0">0%</option>
                          <option value="15">15%</option>
                        </select>
                        <span className="col-span-1"></span>
                        <button type="button" onClick={() => removerItem(idx)} disabled={form.items.length <= 1} className={`col-span-1 p-1 rounded ${isDark ? 'bg-emerald-900/50 text-emerald-400 hover:bg-emerald-800' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`} title="Eliminar">×</button>
                      </div>
                    ))}
                    {form.items.map((it, idx) => {
                      if (it.seriesImeisDevueltos && it.seriesImeisDevueltos.trim()) {
                        return (
                          <div key={`imei-${idx}`} className="ml-20 text-xs">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/50">
                              S/N - IMEI devuelto: {it.seriesImeisDevueltos}
                            </span>
                          </div>
                        );
                      }
                      return null;
                    })}
                    <div className="pt-2">
                      <button type="button" onClick={agregarItem} className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline">+ Agregar ítem</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ③ Resumen inferior */}
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 rounded-b-2xl">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-0">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">Subtotal 15%</span>
                      <span className="font-medium text-right">${fmtMoneda(form.subtotal15)}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">Subtotal 0%</span>
                      <span className="font-medium text-right">${fmtMoneda(form.subtotal0)}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">IVA 15%</span>
                      <span className="font-medium text-right">${fmtMoneda(form.valorIva15)}</span>
                    </div>
                  </div>
                  <div className="md:w-80 ml-auto mt-2 md:mt-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-xl px-4 py-3 flex justify-between items-center font-bold">
                    <span>Total Nota de Crédito</span>
                    <span className="text-lg">{'$' + fmtMoneda(form.total)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => cerrarModal()}
                    style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#1e293b', color: '#f8fafc', fontWeight: 500, cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={emitir}
                    disabled={emitLoading}
                    style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#ffffff', fontWeight: 600, cursor: emitLoading ? 'not-allowed' : 'pointer', opacity: emitLoading ? 0.7 : 1, boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)' }}
                  >
                    {emitLoading ? 'Emitiendo...' : '✓ Emitir Nota de Crédito'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
