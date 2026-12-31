import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api, { carteraAPI, iaAPI } from '../../services/api';
import { fetchPdfBlob } from '../../utils/pdfDownloader';
import { openPdf, viewPdf } from '../../hooks/usePdf';
import CobranzaIaModal from '../../components/ia/CobranzaIaModal';
import { Wallet, AlertTriangle, Coins, FileText } from 'lucide-react';

const METODOS = [
  { value: '01', label: 'Efectivo' },
  { value: '19', label: 'Tarjeta Crédito' },
  { value: '16', label: 'Tarjeta Débito' },
  { value: '20', label: 'Transferencia / Otros' },
];

const fmt = (v) => `$${(Number(v) || 0).toFixed(2)}`;

export default function CuentasPorCobrarPage() {
  const [resumen, setResumen] = useState(null);
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cronograma, setCronograma] = useState(null);
  const [cronogramaId, setCronogramaId] = useState(null);

  const [abonos, setAbonos] = useState(null);
  const [abonosFacturaId, setAbonosFacturaId] = useState(null);
  const [nuevoAbono, setNuevoAbono] = useState({ montoAbono: '', formaPagoSri: '01', numeroComprobante: '', banco: '', observacion: '' });
  const [guardandoAbono, setGuardandoAbono] = useState(false);
  const [mensajeAbono, setMensajeAbono] = useState(null);
  const registrandoRef = useRef(false);

  const [corte, setCorte] = useState(null);
  const [cierreGuardado, setCierreGuardado] = useState(null);
  const [fechaCorte, setFechaCorte] = useState(new Date().toISOString().slice(0, 10));
  const [efectivoContado, setEfectivoContado] = useState('');
  const [transferenciasVerificadas, setTransferenciasVerificadas] = useState('');
  const [observacionesCierre, setObservacionesCierre] = useState('');
  const [descargandoCierre, setDescargandoCierre] = useState(false);
  const [guardandoCierre, setGuardandoCierre] = useState(false);
  const [mensajeCierre, setMensajeCierre] = useState(null);
  const [escanerTransferenciaAbierto, setEscanerTransferenciaAbierto] = useState(false);
  const [escaneandoTransferencia, setEscaneandoTransferencia] = useState(false);
  const [modalEscaner, setModalEscaner] = useState(false);

  const [selectorCobroIA, setSelectorCobroIA] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState('');
  const [cobroIA, setCobroIA] = useState(null);
  const [buscarCartera, setBuscarCartera] = useState('');
  const [filtroCartera, setFiltroCartera] = useState('TODAS');

  const location = useLocation();

  const cargar = async () => {
    try {
      const res = await carteraAPI.resumen();
      const d = res.data || {};
      setResumen(d);
      setFacturas(d.facturasPendientes || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  useEffect(() => {
    if (location.state?.abrirCobroIA) setSelectorCobroIA(true);
  }, [location.state]);

  const clientesCobro = useMemo(() => {
    const map = new Map();
    facturas.forEach((f) => {
      if (f.clienteId == null) return;
      map.set(f.clienteId, {
        id: f.clienteId,
        nombre: f.clienteNombre || `Cliente ${f.clienteId}`,
        telefono: f.clienteTelefono || '',
      });
    });
    return Array.from(map.values()).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [facturas]);

  const facturasFiltradas = facturas.filter((f) => {
    if (filtroCartera === 'CREDITO' && (f.condicionPago || 'CREDITO') !== 'CREDITO') return false;
    if (filtroCartera === 'CONTADO' && (f.condicionPago || 'CREDITO') !== 'CONTADO') return false;
    if (filtroCartera === 'PARCIALES' && String(f.estadoPago || '').toUpperCase() !== 'PARCIAL') return false;
    const q = buscarCartera.trim().toLowerCase();
    if (!q) return true;
    return `${f.clienteNombre || ''}`.toLowerCase().includes(q) || `${f.numeroFacturaCompleto || ''}`.toLowerCase().includes(q);
  });

  const verCronograma = async (id) => {
    try {
      const r = await carteraAPI.cuotas(id);
      setCronograma(r.data || []);
      setCronogramaId(id);
    } catch (e) { console.error(e); }
  };

  const verAbonos = async (id) => {
    try {
      const r = await carteraAPI.abonos(id);
      setAbonos(r.data || []);
      setAbonosFacturaId(id);
    } catch (e) { console.error(e); }
  };

  const cerrarAbonos = () => { setAbonos(null); setAbonosFacturaId(null); setMensajeAbono(null); };
  const cerrarCronograma = () => { setCronograma(null); setCronogramaId(null); };

  const abrirPdfCorte = async () => {
    if (!corte) return;
    setDescargandoCierre(true);
    try {
      const saved = await carteraAPI.corteCajaGuardar(fechaCorte, efectivoContado, observacionesCierre);
      setCierreGuardado(saved.data || null);
      setGuardandoCierre(true);
      setMensajeCierre({ tipo: 'success', texto: 'Cierre de caja guardado correctamente.' });
      const { blob } = await fetchPdfBlob(carteraAPI.corteCajaPdf(fechaCorte, efectivoContado, observacionesCierre));
      if (!viewPdf(blob)) openPdf(blob, `cierre-caja-${fechaCorte}.pdf`);
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message || 'No se pudo guardar o descargar el cierre de caja');
    } finally {
      setDescargandoCierre(false);
      setGuardandoCierre(false);
    }
  };

  const abrirPdfAbono = async (abonoId) => {
    try {
      const { blob } = await fetchPdfBlob(carteraAPI.pdfAbono(abonoId));
      if (!viewPdf(blob)) alert('No se pudo abrir el recibo PDF. Descárgalo desde el botón de descarga si está disponible.');
    } catch (e) { alert(e.message || 'No se pudo abrir el PDF'); }
  };

  const escanearComprobanteTransferencia = async (file, opts = {}) => {
    if (!file) return null;
    setEscaneandoTransferencia(true);
    try {
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
      });
      const res = await iaAPI.leerTransferencia({
        imagenBase64: base64,
        mimeType: file.type,
        montoEsperado: Number(nuevoAbono.montoAbono) || opts.montoEsperado || undefined,
      });
      const data = res.data || {};
      setNuevoAbono((prev) => ({
        ...prev,
        banco: data.bancoOrigen || prev.banco,
        numeroComprobante: data.numeroComprobante || prev.numeroComprobante,
        montoAbono: data.montoTransferido ? String(data.montoTransferido) : prev.montoAbono,
      }));
      if (opts.onDone) opts.onDone(data);
      const alertas = data.alertasValidacion || [];
      if (alertas.length > 0) {
        setMensajeAbono({ tipo: 'warning', texto: 'IA detectó alertas: ' + alertas.join(', ') });
      } else {
        setMensajeAbono({ tipo: 'success', texto: 'Comprobante leído con IA: ' + (data.bancoOrigen || '-') + ' - ' + (data.numeroComprobante || '-') });
      }
      return data;
    } catch (e) {
      alert(e.message || 'No se pudo leer el comprobante con IA');
      return null;
    } finally {
      setEscaneandoTransferencia(false);
      if (!opts.cerrarModal) setEscanerTransferenciaAbierto(false);
    }
  };

  const extraerMensajeError = (err) => {
    const data = err?.response?.data;
    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object') {
      if (data.message) return data.message;
      if (data.error) return data.error;
      try {
        const json = JSON.stringify(data);
        if (json && json !== '{}') return json;
      } catch { /* ignore */ }
    }
    if (err?.message) return err.message;
    return 'No se pudo completar la operación. Intente nuevamente.';
  };

  const registrarAbonoCon = async (payload) => {
    if (!abonosFacturaId || registrandoRef.current) return null;
    const monto = parseFloat(payload.montoAbono);
    if (!monto || monto <= 0) { alert('Ingrese un monto válido'); return null; }
    registrandoRef.current = true;
    setGuardandoAbono(true);
    setMensajeAbono(null);
    try {
      const res = await carteraAPI.registrarAbono(abonosFacturaId, {
        montoAbono: monto,
        formaPagoSri: payload.formaPagoSri || '01',
        numeroComprobante: payload.numeroComprobante || null,
        banco: payload.banco || null,
        observacion: payload.observacion || null,
      });
      const abonoId = res.data?.id;
      setNuevoAbono({ montoAbono: '', formaPagoSri: '01', numeroComprobante: '', banco: '', observacion: '' });

      try {
        await cargar();
        const r = await carteraAPI.abonos(abonosFacturaId);
        setAbonos(r.data || []);
      } catch (refreshErr) {
        console.error(refreshErr);
      }

      setMensajeAbono({ tipo: 'success', texto: `Abono de ${fmt(monto)} registrado correctamente${abonoId ? ` (N° ${abonoId})` : ''}.` });

      if (abonoId) {
        try {
          const { blob } = await fetchPdfBlob(carteraAPI.pdfAbono(abonoId));
          if (!viewPdf(blob)) {
            openPdf(blob, `recibo-abono-${abonoId}.pdf`);
          }
        } catch (pdfErr) {
          setMensajeAbono({ tipo: 'warning', texto: `Abono registrado correctamente, pero no se pudo abrir el recibo PDF: ${extraerMensajeError(pdfErr)}` });
        }
      }
      return abonoId;
    } catch (err) {
      setMensajeAbono({ tipo: 'error', texto: extraerMensajeError(err) });
      return null;
    } finally {
      registrandoRef.current = false;
      setGuardandoAbono(false);
    }
  };

  const registrarAbono = async (e) => {
    e.preventDefault();
    if (!abonosFacturaId || registrandoRef.current) return;
    const monto = parseFloat(nuevoAbono.montoAbono);
    if (!monto || monto <= 0) { alert('Ingrese un monto válido'); return; }
    await registrarAbonoCon({
      montoAbono: monto,
      formaPagoSri: nuevoAbono.formaPagoSri,
      numeroComprobante: nuevoAbono.numeroComprobante,
      banco: nuevoAbono.banco,
      observacion: nuevoAbono.observacion,
    });
  };

  const cargarCorte = async () => {
    try {
      const r = await carteraAPI.corteCaja(fechaCorte);
      setCorte(r.data);
    } catch (e) { console.error(e); alert('No se pudo generar el corte de caja'); }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen pt-3 px-5 pb-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-blue-700 dark:text-blue-300">
              COBRANZA Y GESTIÓN DE CARTERA
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Cuentas por Cobrar</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Control de saldos pendientes, amortización de cuotas, abonos y conciliación inteligente con IA.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectorCobroIA(true)}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold whitespace-nowrap transition-colors"
            >
              Cobro IA
            </button>
            <button
              onClick={cargarCorte}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold whitespace-nowrap transition-colors"
            >
              Corte de Caja del Día
            </button>
          </div>
        </div>
      </div>

      {loading ? <p>Cargando...</p> : resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total por Cobrar</span>
              <Wallet className="h-4 w-4 shrink-0 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">{fmt(resumen.totalPorCobrar)}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Saldos pendientes de la cartera</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Vencido</span>
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">{fmt(resumen.totalVencido)}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Facturas con vencimiento vencido</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cobrado Este Mes</span>
              <Coins className="h-4 w-4 shrink-0 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{fmt(resumen.cobradoEsteMes)}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Abonos registrados en el mes</div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Facturas Pendientes</span>
              <FileText className="h-4 w-4 shrink-0 text-sky-500" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{resumen.totalFacturasPendientes}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Comprobantes con saldo abierto</div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            placeholder="Buscar por cliente o N° de factura..."
            value={buscarCartera}
            onChange={(e) => setBuscarCartera(e.target.value)}
            className="w-full sm:flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <div className="flex shrink-0 gap-1">
            {[
              { key: 'TODAS', label: 'Todas' },
              { key: 'CREDITO', label: 'Crédito' },
              { key: 'CONTADO', label: 'Contado' },
              { key: 'PARCIALES', label: 'Parciales' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFiltroCartera(f.key)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filtroCartera === f.key
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
            <tr>
              <th className="px-3 py-2 text-left">N° Factura</th>
              <th className="px-3 py-2 text-left">Cliente</th>
              <th className="px-3 py-2 text-left">Condición</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Saldo</th>
              <th className="px-3 py-2 text-center">Estado</th>
              <th className="px-3 py-2 text-center">Vencimiento</th>
              <th className="px-3 py-2 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {facturasFiltradas.length === 0 ? (
              <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500">No hay facturas para el filtro actual</td></tr>
            ) : facturasFiltradas.map(f => (
              <tr key={f.id} className="border-t border-slate-200 dark:border-slate-800">
                <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{f.numeroFacturaCompleto}</td>
                <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{f.clienteNombre}</td>
                <td className="px-3 py-2">
                  {(f.condicionPago || 'CREDITO') === 'CREDITO' ? (
                    <span className="inline-flex items-center rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 px-2.5 py-1 text-xs font-semibold">
                      {f.condicionPago || 'CREDITO'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 px-2.5 py-1 text-xs font-semibold">
                      {f.condicionPago || 'CONTADO'}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">{fmt(f.totalFactura)}</td>
                <td className="px-3 py-2 text-right font-bold text-slate-900 dark:text-white">{fmt(f.saldoPendiente)}</td>
                <td className="px-3 py-2 text-center">
                  {String(f.estadoPago || '').toUpperCase() === 'PARCIAL' ? (
                    <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-1 text-xs font-semibold">
                      • PARCIAL
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 px-2.5 py-1 text-xs font-semibold">
                      • PENDIENTE
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-center">{f.fechaVencimiento ? f.fechaVencimiento.slice(0, 10) : '-'}</td>
                <td className="px-3 py-2 text-center space-x-1">
                  <button onClick={() => verCronograma(f.id)} className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white">📅 Cuotas</button>
                  <button onClick={() => verAbonos(f.id)} className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white">💰 Abonos</button>
                  <button
                    onClick={() => setCobroIA({ clienteId: f.clienteId, clienteNombre: f.clienteNombre, clienteTelefono: f.clienteTelefono })}
                    className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white"
                    title="Generar cobranza con IA"
                  >
                    🤖 Cobro IA
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectorCobroIA && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">🤖 Cobro IA</h2>
              <button
                onClick={() => setSelectorCobroIA(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cerrar
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
              Selecciona un cliente con facturas pendientes para redactar los mensajes de cobro.
            </p>
            <select
              value={clienteSeleccionado}
              onChange={(e) => setClienteSeleccionado(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-2 text-sm mb-3"
            >
              <option value="">Selecciona un cliente...</option>
              {clientesCobro.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSelectorCobroIA(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const cliente = clientesCobro.find((c) => String(c.id) === clienteSeleccionado);
                  if (!cliente) return;
                  setCobroIA({ clienteId: cliente.id, clienteNombre: cliente.nombre, clienteTelefono: cliente.telefono });
                  setSelectorCobroIA(false);
                  setClienteSeleccionado('');
                }}
                disabled={!clienteSeleccionado}
                className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm disabled:opacity-50"
              >
                Generar cobranza
              </button>
            </div>
          </div>
        </div>
      )}

      {cobroIA && (
        <CobranzaIaModal
          isOpen={true}
          onClose={() => setCobroIA(null)}
          clienteId={cobroIA.clienteId}
          clienteNombre={cobroIA.clienteNombre}
          clienteTelefono={cobroIA.clienteTelefono}
        />
      )}

      {cronograma && cronogramaId !== null && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-3xl max-h-[80vh] overflow-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Cronograma de Cuotas (Factura #{cronogramaId})</h2>
              <button onClick={cerrarCronograma} className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Cerrar</button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                <tr>
                  <th className="px-2 py-2 text-left">N°</th>
                  <th className="px-2 py-2 text-left">Vencimiento</th>
                  <th className="px-2 py-2 text-right">Capital</th>
                  <th className="px-2 py-2 text-right">Interés</th>
                  <th className="px-2 py-2 text-right">Valor Cuota</th>
                  <th className="px-2 py-2 text-right">Saldo</th>
                  <th className="px-2 py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody>
                {cronograma.length === 0 ? (
                  <tr><td colSpan="7" className="px-3 py-8 text-center text-slate-600 dark:text-slate-400">No hay cuotas generadas para esta factura</td></tr>
                ) : cronograma.map(c => (
                  <tr key={c.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{c.numeroCuota}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{c.fechaVencimiento ? c.fechaVencimiento.slice(0, 10) : '-'}</td>
                    <td className="px-2 py-2 text-right">{fmt(c.valorCapital)}</td>
                    <td className="px-2 py-2 text-right">{fmt(c.valorInteres)}</td>
                    <td className="px-2 py-2 text-right">{fmt(c.valorCuotaTotal)}</td>
                    <td className="px-2 py-2 text-right">{fmt(c.saldoCuota)}</td>
                    <td className="px-2 py-2 text-center">{c.estadoCuota}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {abonos && abonosFacturaId !== null && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-2xl max-h-[85vh] overflow-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Abonos de la Factura #{abonosFacturaId}</h2>
              <button onClick={cerrarAbonos} className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Cerrar</button>
            </div>

            {mensajeAbono && (
              <div className={`mb-3 px-3 py-2 rounded-lg text-sm border ${mensajeAbono.tipo === 'error'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                : mensajeAbono.tipo === 'warning'
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                  : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'}`}>
                {mensajeAbono.texto}
              </div>
            )}

            <form onSubmit={registrarAbono} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 p-3 bg-slate-100/50 dark:bg-slate-800/50 rounded-lg">
              {nuevoAbono.formaPagoSri === '20' ? (
                <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Comprobante / Referencia (opcional)</div>
                    <input
                      type="text" placeholder="N° Comprobante / Referencia"
                      value={nuevoAbono.numeroComprobante}
                      onChange={(e) => setNuevoAbono({ ...nuevoAbono, numeroComprobante: e.target.value })}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Banco</div>
                    <input
                      type="text" placeholder="Banco (ej. Banco Pichincha)"
                      value={nuevoAbono.banco}
                      onChange={(e) => setNuevoAbono({ ...nuevoAbono, banco: e.target.value })}
                      onPaste={(e) => {
                        const file = e.clipboardData?.files?.[0];
                        if (file && file.type?.startsWith('image/')) { e.preventDefault(); escanearComprobanteTransferencia(file); }
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
                    />
                    <input
                      type="file" accept="image/*" id="inputComprobanteIA" className="hidden text-slate-800 dark:text-slate-100"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) escanearComprobanteTransferencia(file, { cerrarModal: true });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setModalEscaner(true)}
                      disabled={escaneandoTransferencia}
                      className="mt-1 px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium disabled:opacity-50"
                    >
                      {escaneandoTransferencia ? '🤖 Escaneando...' : '🤖 Escanear / Pegar imagen'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="col-span-2 text-xs font-bold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider">Comprobante / Referencia (opcional)</div>
                  <input
                    type="text" placeholder="N° Comprobante / Referencia"
                    value={nuevoAbono.numeroComprobante}
                    onChange={(e) => setNuevoAbono({ ...nuevoAbono, numeroComprobante: e.target.value })}
                    className="col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
                  />
                </>
              )}
              <input
                type="number" step="0.01" min="0.01" placeholder="Monto abono"
                value={nuevoAbono.montoAbono}
                onChange={(e) => setNuevoAbono({ ...nuevoAbono, montoAbono: e.target.value })}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
                required
              />
              <select
                value={nuevoAbono.formaPagoSri}
                onChange={(e) => setNuevoAbono({ ...nuevoAbono, formaPagoSri: e.target.value })}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
              >
                {METODOS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <input
                type="text" placeholder="Observación"
                value={nuevoAbono.observacion}
                onChange={(e) => setNuevoAbono({ ...nuevoAbono, observacion: e.target.value })}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm"
              />
              <button
                type="submit"
                disabled={guardandoAbono}
                className="sm:col-span-2 px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50"
              >
                {guardandoAbono ? 'Registrando...' : '💰 Registrar Abono y generar Recibo PDF'}
              </button>
            </form>

            <table className="w-full text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                <tr>
                  <th className="px-2 py-2 text-left">N° Abono</th>
                  <th className="px-2 py-2 text-left">Fecha/Hora</th>
                  <th className="px-2 py-2 text-right">Monto</th>
                  <th className="px-2 py-2 text-left">Forma Pago</th>
                  <th className="px-2 py-2 text-center">Recibo PDF</th>
                </tr>
              </thead>
              <tbody>
                {abonos.length === 0 ? (
                  <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-600 dark:text-slate-400">Sin abonos registrados</td></tr>
                ) : abonos.map(a => (
                  <tr key={a.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{a.id}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{a.fechaAbono ? a.fechaAbono.slice(0, 16).replace('T', ' ') : '-'}</td>
                    <td className="px-2 py-2 text-right">{fmt(a.montoAbono)}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{a.formaPagoSri || '01'}</td>
                    <td className="px-2 py-2 text-center">
                      <button onClick={() => abrirPdfAbono(a.id)} className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white">
                        🖨️ Recibo PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalEscaner && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Escanear comprobante con IA</h2>
              <button onClick={() => setModalEscaner(false)} className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Cerrar</button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">Sube una imagen del comprobante o pégala desde el portapapeles (Ctrl+V). Al leerla se cargan el monto, el banco y la referencia; luego registras el abono y generas el recibo PDF.</p>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center text-xs mb-3 ${escaneandoTransferencia ? 'border-blue-500' : 'border-slate-600'}`}
              onPaste={(e) => {
                const file = e.clipboardData?.files?.[0];
                if (file && file.type?.startsWith('image/')) { e.preventDefault(); escanearComprobanteTransferencia(file, { cerrarModal: true }); }
              }}
            >
              {escaneandoTransferencia ? (
                <span className="text-sky-700 dark:text-sky-400">🤖 Leyendo comprobante con IA...</span>
              ) : (
                <>
                  <div className="text-2xl mb-1">🧾</div>
                  <div>Arrastra o pega aquí una imagen (Ctrl+V)</div>
                  <input
                    type="file" accept="image/*" className="hidden text-slate-800 dark:text-slate-100" id="inputEscanerModal"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) escanearComprobanteTransferencia(f, { cerrarModal: true }); }}
                  />
                  <button type="button" onClick={() => document.getElementById('inputEscanerModal')?.click()} className="mt-2 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs">
                    Subir imagen
                  </button>
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="bg-slate-50 dark:bg-slate-950 rounded p-2"><div className="text-slate-600 dark:text-slate-400">Monto cargado</div><div className="font-bold text-emerald-700 dark:text-emerald-400">{nuevoAbono.montoAbono || '—'}</div></div>
              <div className="bg-slate-50 dark:bg-slate-950 rounded p-2"><div className="text-slate-600 dark:text-slate-400">Banco</div><div className="font-bold">{nuevoAbono.banco || '—'}</div></div>
              <div className="bg-slate-50 dark:bg-slate-950 rounded p-2 col-span-2"><div className="text-slate-600 dark:text-slate-400">Comprobante / Ref.</div><div className="font-bold">{nuevoAbono.numeroComprobante || '—'}</div></div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!nuevoAbono.montoAbono) { alert('Primero escanea o captura el comprobante para cargar el monto'); return; }
                await registrarAbonoCon({
                  montoAbono: nuevoAbono.montoAbono,
                  formaPagoSri: nuevoAbono.formaPagoSri || '20',
                  numeroComprobante: nuevoAbono.numeroComprobante,
                  banco: nuevoAbono.banco,
                  observacion: nuevoAbono.observacion,
                });
                setModalEscaner(false);
              }}
              disabled={escaneandoTransferencia || !nuevoAbono.montoAbono}
              className="w-full px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50"
            >
              💰 Registrar abono y generar recibo PDF
            </button>
          </div>
        </div>
      )}

      {corte && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-2xl max-h-[85vh] overflow-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Corte de Caja — {corte.fecha}</h2>
              <button onClick={() => setCorte(null)} className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600">Cerrar</button>
            </div>
             <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-600 dark:text-slate-400">(+) Efectivo Cobrado</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{fmt(corte.totalEfectivo)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-600 dark:text-slate-400">(-) Gastos en Efectivo</div>
                <div className="text-lg font-bold text-rose-700 dark:text-rose-400">{fmt(corte.totalGastosEfectivo)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 col-span-2">
                <div className="text-xs text-slate-600 dark:text-slate-400">(=) Efectivo Neto Esperado en Gaveta</div>
                <div className="text-lg font-bold text-amber-700 dark:text-amber-400">{fmt(corte.efectivoNetoEsperadoEnGaveta)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-600 dark:text-slate-400">Total Transferencias</div>
                <div className="text-lg font-bold text-sky-700 dark:text-sky-400">{fmt(corte.totalTransferencias)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-600 dark:text-slate-400">Total Tarjetas</div>
                <div className="text-lg font-bold text-violet-400">{fmt(corte.totalTarjetas)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 col-span-2">
                <div className="text-xs text-slate-600 dark:text-slate-400">Total General Recaudado</div>
                <div className="text-lg font-bold text-amber-700 dark:text-amber-400">{fmt(corte.totalGeneral)}</div>
              </div>
            </div>
            {/* Arqueo de Gaveta */}
            <div className="mb-4 p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">💵 Arqueo de Gaveta</span>
              </div>
              {mensajeCierre && (
                <div className={`mb-2 px-2 py-1 rounded text-xs border ${mensajeCierre.tipo === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/40 text-rose-200'}`}>
                  {mensajeCierre.texto}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Efectivo Físico Contado ($)</label>
                  <input
                    type="number" step="0.01" min="0"
                    value={efectivoContado}
                    onChange={(e) => setEfectivoContado(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Diferencia</label>
                  <div className={`
                    text-xs font-bold py-1 px-2 rounded text-center
                    ${efectivoContado === '' || !corte
                      ? 'text-slate-500 bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'
                      : (() => {
                          const dif = Number(efectivoContado) - Number(corte.efectivoNetoEsperadoEnGaveta || 0);
                          if (dif === 0) return 'text-emerald-600 bg-emerald-500/20 border-emerald-500/40';
                          if (dif < 0) return 'text-rose-600 bg-rose-500/20 border-rose-500/40';
                          return 'text-amber-600 bg-amber-500/20 border-amber-500/40';
                        })()
                      }
                  `}
                  >
                    {efectivoContado === '' || !corte ? '—'
                      : (() => {
                          const dif = Number(efectivoContado) - Number(corte.efectivoNetoEsperadoEnGaveta || 0);
                          const sign = dif >= 0 ? '+' : '-';
                          const abs = Math.abs(dif).toFixed(2);
                          if (dif === 0) return `✅ Caja Cuadrada ($0.00)`;
                          if (dif < 0) return `⚠️ Faltando: -$${abs}`;
                          return `ℹ️ Sobrante: +$${abs}`;
                        })()}
                  </div>
                </div>
                <div className="flex flex-col justify-end">
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Observaciones</label>
                  <textarea
                    value={observacionesCierre}
                    onChange={(e) => setObservacionesCierre(e.target.value)}
                    placeholder="Observaciones de cierre..."
                    rows={2}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <button onClick={abrirPdfCorte} disabled={descargandoCierre || !corte}
                  className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {descargandoCierre ? '🖨️ Generando...' : '🖨️ Descargar Cierre de Caja (PDF)'}
                </button>
              </div>
            </div>
            {/* Último cierre guardado */}
            {cierreGuardado && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-900/30 border border-emerald-500/40">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase">💾 Último cierre guardado</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Fecha</div>
                    <div className="text-emerald-700 dark:text-emerald-400 font-bold">{cierreGuardado.fechaCierre}</div>
                  </div>
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Efectivo Sistema</div>
                    <div className="text-emerald-700 dark:text-emerald-400 font-bold">{fmt(cierreGuardado.efectivoSistema)}</div>
                  </div>
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Efectivo Contado</div>
                    <div className="text-emerald-700 dark:text-emerald-400 font-bold">{fmt(cierreGuardado.efectivoContado)}</div>
                  </div>
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Diferencia</div>
                    <div className={`
                      font-bold
                      ${Number(cierreGuardado.diferencia || 0) === 0 ? 'text-emerald-400'
                        : Number(cierreGuardado.diferencia) < 0 ? 'text-rose-400' : 'text-amber-400'}
                    `}>
                      {fmt(cierreGuardado.diferencia)}
                    </div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Usuario</div>
                    <div className="text-emerald-700 dark:text-emerald-400">{cierreGuardado.usuarioCierre}</div>
                  </div>
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Registrado</div>
                    <div className="text-emerald-700 dark:text-emerald-400">{cierreGuardado.fechaRegistro ? cierreGuardado.fechaRegistro.slice(0, 16).replace('T', ' ') : '-'}</div>
                  </div>
                  <div>
                    <div className="text-slate-600 dark:text-slate-400">Observaciones</div>
                    <div className="text-emerald-700 dark:text-emerald-400">{cierreGuardado.observaciones || '—'}</div>
                  </div>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 mb-3">
              <input type="date" value={fechaCorte} onChange={(e) => setFechaCorte(e.target.value)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm" />
              <button onClick={cargarCorte} className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm">Consultar</button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                <tr>
                  <th className="px-2 py-2 text-left">Tipo</th>
                  <th className="px-2 py-2 text-left">Referencia</th>
                  <th className="px-2 py-2 text-left">Cliente</th>
                  <th className="px-2 py-2 text-right">Monto</th>
                  <th className="px-2 py-2 text-left">Método</th>
                </tr>
              </thead>
              <tbody>
                {(corte.transacciones || []).map(t => (
                  <tr key={t.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{t.tipo}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{t.referencia}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{t.cliente}</td>
                    <td className="px-2 py-2 text-right">{fmt(t.monto)}</td>
                    <td className="px-2 py-2 text-slate-800 dark:text-slate-100">{t.metodoPago}</td>
                  </tr>
                ))}
                {(corte.transacciones || []).length === 0 && (
                  <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-600 dark:text-slate-400">Sin transacciones en la fecha seleccionada</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
