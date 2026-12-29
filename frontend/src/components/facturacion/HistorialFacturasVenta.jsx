import React, { useState, useEffect, useCallback } from 'react';
import { facturaAPI } from '../../services/api';
import { Button } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { fetchPdfBlob } from '../../utils/pdfDownloader';
import { Receipt, Printer, Trash2, Loader2, Search } from 'lucide-react';
import { formatear2 } from '../../utils/finanzasErp';

export default function HistorialFacturasVenta() {
  const { user } = useAuth();
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroNumero, setFiltroNumero] = useState('');
  const [filtroComprobante, setFiltroComprobante] = useState('');
  const [mensaje, setMensaje] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await facturaAPI.listar();
      setFacturas(res.data || []);
    } catch { setMensaje({ tipo: 'error', texto: 'Error al cargar facturas.' }); }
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

  const filtradas = facturas.filter(f => {
    const c = (f.clienteNombre || '').toLowerCase();
    const n = (f.numeroFacturaCompleto || '').toLowerCase();
    const comp = (f.numeroComprobanteTransferencia || '').toLowerCase();
    return (filtroCliente === '' || c.includes(filtroCliente.toLowerCase()))
      && (filtroNumero === '' || n.includes(filtroNumero.toLowerCase()))
      && (filtroComprobante === '' || comp.includes(filtroComprobante.toLowerCase()));
  });

  const esAdmin = user?.rol === 'ADMIN';

  return (
    <div className="bg-slate-900 text-slate-100 min-h-screen pt-3 px-5 pb-6">
      <div className="flex items-center gap-3 mb-4">
        <Receipt className="w-6 h-6 text-emerald-400" />
        <h1 className="text-xl font-bold">Historial de Facturas</h1>
        <Button onClick={cargar} className="ml-auto text-sm" variant="outline"><Search className="w-4 h-4 mr-1" /> Refrescar</Button>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <input value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)} placeholder="Cliente..." className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm w-56" />
        <input value={filtroNumero} onChange={(e) => setFiltroNumero(e.target.value)} placeholder="N° Factura..." className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm w-56" />
        <input value={filtroComprobante} onChange={(e) => setFiltroComprobante(e.target.value)} placeholder="Comp. Transferencia..." className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm w-56" />
      </div>

      {mensaje && (
        <div className={`mb-3 p-2 rounded text-xs ${mensaje.tipo === 'ok' ? 'bg-emerald-900/30 border border-emerald-500/40 text-emerald-200' : 'bg-rose-900/30 border border-rose-500/40 text-rose-200'}`}>{mensaje.texto}</div>
      )}

      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-slate-400 flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Cargando...</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-800">
              <tr>
                <th className="px-3 py-2 text-left text-slate-400">N° Factura</th>
                <th className="px-3 py-2 text-left text-slate-400">Cliente</th>
                <th className="px-3 py-2 text-right text-slate-400">Total</th>
                <th className="px-3 py-2 text-center text-slate-400">Forma Pago</th>
                <th className="px-3 py-2 text-center text-slate-400">Comp. Transferencia</th>
                <th className="px-3 py-2 text-center text-slate-400">Estado</th>
                <th className="px-3 py-2 text-center text-slate-400">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Sin facturas.</td></tr>}
              {filtradas.map(f => (
                <tr key={f.id} className="border-t border-slate-800">
                  <td className="px-3 py-2 font-mono text-slate-200">{f.numeroFacturaCompleto}</td>
                  <td className="px-3 py-2 text-slate-300">{f.clienteNombre}</td>
                  <td className="px-3 py-2 text-right text-emerald-300">${formatear2(f.totalFactura)}</td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${f.formaPagoSri === '20' ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-700/30 text-slate-400'}`}>
                      {f.formaPagoSri === '20' ? 'Transferencia' : (f.formaPagoSri === '01' ? 'Efectivo' : f.formaPagoSri === '19' ? 'Tarjeta Crédito' : f.formaPagoSri === '16' ? 'Tarjeta Débito' : 'Otro')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {f.numeroComprobanteTransferencia ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-xs font-mono text-slate-200 break-all">{f.numeroComprobanteTransferencia}</span>
                        {f.bancoOrigenTransferencia && (
                          <span className="text-[10px] text-blue-400">{f.bancoOrigenTransferencia}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">-</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${f.estadoFactura === 'ANULADA' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{f.estadoFactura}</span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => reimprimir(f.id)} className="p-1 rounded text-slate-300 hover:bg-slate-700" title="Reimprimir PDF"><Printer className="w-4 h-4" /></button>
                      {esAdmin && f.estadoFactura !== 'ANULADA' && (
                        <button onClick={() => anular(f.id)} className="p-1 rounded text-rose-400 hover:bg-rose-500/10" title="Anular (ADMIN)"><Trash2 className="w-4 h-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
