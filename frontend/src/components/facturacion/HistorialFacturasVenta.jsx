import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { facturaAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { fetchPdfBlob } from '../../utils/pdfDownloader';
import { Receipt, Printer, Trash2, Loader2, Search, FileText, RefreshCw, Plus, CreditCard, AlertCircle, CheckCircle2, Archive } from 'lucide-react';
import { formatear2 } from '../../utils/finanzasErp';

export default function HistorialFacturasVenta() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroNumero, setFiltroNumero] = useState('');
  const [filtroComprobante, setFiltroComprobante] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [mensaje, setMensaje] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await facturaAPI.listar();
      setFacturas(res.data || []);
    } catch (e) { setMensaje({ tipo: 'error', texto: e.response?.data?.message || JSON.stringify(e.response?.data) || 'Error al cargar facturas.' }); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const reimprimir = async (id) => {
    try {
      const { blob, filename } = await fetchPdfBlob(facturaAPI.pdf(id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `factura-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { setMensaje({ tipo: 'error', texto: e.message }); }
  };

  const anular = async (id) => {
    if (!window.confirm('¿Anular esta factura? Se restaurará el stock y se regresarán los IMEIs a DISPONIBLE.')) return;
    try {
      await facturaAPI.anular(id);
      setMensaje({ tipo: 'ok', texto: 'Factura anulada correctamente.' });
      cargar();
    } catch (e) { setMensaje({ tipo: 'error', texto: e.response?.data?.message || e.message }); }
  };

  const filtradas = useMemo(() => facturas.filter(f => {
    const c = (f.clienteNombre || '').toLowerCase();
    const n = (f.numeroFacturaCompleto || '').toLowerCase();
    const comp = (f.numeroComprobanteTransferencia || '').toLowerCase();
    const estado = (f.estadoFactura || '').toUpperCase();
    const matchCliente = filtroCliente === '' || c.includes(filtroCliente.toLowerCase());
    const matchNumero = filtroNumero === '' || n.includes(filtroNumero.toLowerCase());
    const matchComp = filtroComprobante === '' || comp.includes(filtroComprobante.toLowerCase());
    const matchEstado = filtroEstado === 'todos' || (filtroEstado === 'emitidas' && estado !== 'ANULADA') || (filtroEstado === 'anuladas' && estado === 'ANULADA');
    return matchCliente && matchNumero && matchComp && matchEstado;
  }), [facturas, filtroCliente, filtroNumero, filtroComprobante, filtroEstado]);

  const kpis = useMemo(() => {
    const activas = filtradas.filter(f => f.estadoFactura !== 'ANULADA');
    const anuladas = filtradas.filter(f => f.estadoFactura === 'ANULADA');
    const totalFacturado = activas.reduce((sum, f) => sum + (parseFloat(f.totalFactura) || 0), 0);
    const credito = activas.filter(f => f.condicionPago === 'CREDITO');
    const montoCredito = credito.reduce((sum, f) => sum + (parseFloat(f.totalFactura) || 0), 0);
    return [
      { label: 'COMPROBANTES EMITIDOS', valor: activas.length, subtitulo: 'Autorizadas / Internas', border: 'border-emerald-500', icon: <FileText className="w-5 h-5 text-emerald-500" /> },
      { label: 'TOTAL FACTURADO', valor: `$${formatear2(totalFacturado)}`, subtitulo: 'Ventas autorizadas', border: 'border-sky-500', icon: <CreditCard className="w-5 h-5 text-sky-500" /> },
      { label: 'VENTAS A CRÉDITO', valor: `${credito.length}`, subtitulo: `$${formatear2(montoCredito)} pendiente`, border: 'border-amber-500', icon: <AlertCircle className="w-5 h-5 text-amber-500" /> },
      { label: 'COMPROBANTES ANULADOS', valor: anuladas.length, subtitulo: 'Sin efecto tributario', border: 'border-rose-500', icon: <Archive className="w-5 h-5 text-rose-500" /> },
    ];
  }, [filtradas]);

  const esAdmin = user?.rol === 'ADMIN';

  const formaPagoBadge = (valor) => {
    switch (valor) {
      case '20': return { label: 'Transferencia', className: 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60' };
      case '01': return { label: 'Efectivo', className: 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700' };
      case '19': return { label: 'Crédito', className: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60' };
      case '16': return { label: 'Tarjeta', className: 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60' };
      default: return { label: 'Otro', className: 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' };
    }
  };

  const FormaPagoBadge = ({ valor }) => {
    const { label, className } = formaPagoBadge(valor);
    return <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold ${className}`}>{label}</span>;
  };

  const estadoBadgeClass = (estado) =>
    estado === 'ANULADA'
      ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60'
      : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60';

  return (
    <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen pt-4 px-6 pb-8">
      {/* Mensajes */}
      {mensaje && (
        <div className={`mb-4 p-3 rounded-lg text-sm border ${mensaje.tipo === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800/60 dark:text-emerald-400' : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800/60 dark:text-rose-400'}`}>{mensaje.texto}</div>
      )}

      {/* Cabecera Ejecutiva */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/60 dark:text-emerald-400 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-tighter">FACTURACIÓN ELECTRÓNICA · SRI 01</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Historial de Facturas</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Consulta de comprobantes emitidos, reimpresión de RIDE PDF, referencias bancarias y control de anulaciones.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <button onClick={cargar} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <RefreshCw className="w-4 h-4" /> Refrescar
            </button>
            <button onClick={() => navigate('/pos')} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <CreditCard className="w-4 h-4 mr-1" /> Ir al POS
            </button>
            <button onClick={() => navigate('/facturas/nueva')} className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 shadow-lg shadow-emerald-950/25 transition-colors">
              <Plus className="w-4 h-4 mr-1" /> Nueva factura
            </button>
          </div>
        </div>
      </div>

      {/* 4 Tarjetas KPI Superiores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((k, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${k.border} bg-emerald-50/50 dark:bg-emerald-950/20`}>
                {k.icon}
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{k.label}</span>
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{k.valor}</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{k.subtitulo}</p>
          </div>
        ))}
      </div>

      {/* Barra de Filtros Completa */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Cliente</label>
            <input value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)} placeholder="Cliente..." className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors" />
          </div>
          <div className="col-span-1 sm:col-span-1 md:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">N° Factura</label>
            <input value={filtroNumero} onChange={(e) => setFiltroNumero(e.target.value)} placeholder="N° Factura..." className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors" />
          </div>
          <div className="col-span-1 md:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Comp. Transferencia</label>
            <input value={filtroComprobante} onChange={(e) => setFiltroComprobante(e.target.value)} placeholder="Comp. Transferencia..." className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors" />
          </div>
          <div className="col-span-1 md:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Estado</label>
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors">
              <option value="todos">Todos</option>
              <option value="emitidas">Emitidas</option>
              <option value="anuladas">Anuladas</option>
            </select>
          </div>
          <div className="col-span-1 md:col-span-1 flex items-end">
            <button onClick={cargar} className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-3 py-2 text-sm font-semibold transition-colors dark:bg-slate-700 dark:hover:bg-slate-600">
              <Search className="w-4 h-4 mr-1.5" /> Buscar
            </button>
          </div>
        </div>
      </div>

      {/* Contenido Principal */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
        ) : filtradas.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-400 dark:text-slate-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Aún no hay facturas registradas</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
              No se encontraron comprobantes con los filtros aplicados. Ajusta los filtros o emite tu primera factura.
            </p>
            <button onClick={() => navigate('/facturas/nueva')} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-emerald-950/25 transition-colors">
              <Plus className="w-4 h-4 mr-2" /> + Emitir primera factura
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">N° Factura</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Cliente</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Forma Pago</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Comp. Transferencia</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtradas.map(f => (
                  <tr key={f.id} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-slate-900 dark:text-white">{f.numeroFacturaCompleto}</td>
                    <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{f.clienteNombre || '—'}</td>
                    <td className="px-4 py-3 text-right text-sm font-mono text-emerald-700 dark:text-emerald-400">${formatear2(f.totalFactura)}</td>
                    <td className="px-4 py-3 text-center">
                      <FormaPagoBadge valor={f.formaPagoSri} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      {f.numeroComprobanteTransferencia ? (
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs font-mono text-slate-900 dark:text-white break-all">{f.numeroComprobanteTransferencia}</span>
                          {f.bancoOrigenTransferencia && (
                            <span className="text-[10px] text-sky-600 dark:text-sky-400">{f.bancoOrigenTransferencia}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-500">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${estadoBadgeClass(f.estadoFactura)}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${f.estadoFactura === 'ANULADA' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                        {f.estadoFactura === 'ANULADA' ? 'Anulada' : 'Emitida'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => reimprimir(f.id)} className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-50/50 transition-colors" title="Reimprimir PDF RIDE"><Printer className="w-4 h-4" /></button>
                        {esAdmin && f.estadoFactura !== 'ANULADA' && (
                          <button onClick={() => anular(f.id)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-50/50 transition-colors" title="Anular (ADMIN)"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
