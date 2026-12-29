import React, { useState, useEffect, useRef, useCallback } from 'react';
import { facturaAPI, inventarioAPI, repuestosAPI, proformasAPI, ordenesAPI, iaAPI } from '../../services/api';
import { clientesAPI } from '../../services/api';
import { Button } from '../ui';
import { useToast } from '../../components/ui/Toast';
import { Search, ShoppingCart, UserPlus, FileText, Receipt, Trash2, Loader2, AlertCircle, X, Phone, CreditCard, CheckCircle2, Save, Mail } from 'lucide-react';
import { fetchPdfBlob } from '../../utils/pdfDownloader';
import { formatear2, calcularTotalesCarrito, redondear2 } from '../../utils/finanzasErp';
import ValidadorTransferenciaModal from '../ia/ValidadorTransferenciaModal';

const LIMITE_CF = 50.00;
const INTERES_MENSUAL_PCT = 3.76;

const emptyCliente = { tipoIdentificacion: '07', numeroIdentificacion: '9999999999999', nombre: 'CONSUMIDOR FINAL', telefono: '', email: '' };

export default function PuntoVentaPos() {
  const { addToast } = useToast();
  const [cliente, setCliente] = useState({ tipoIdentificacion: '05', numeroIdentificacion: '', nombre: '', telefono: '', email: '', direccion: '' });
  const [carrito, setCarrito] = useState([]);
  const [formaPago, setFormaPago] = useState('01');
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [cargandoOrden, setCargandoOrden] = useState(false);
  const [mostrarCargar, setMostrarCargar] = useState(false);
  const [opciones, setOpciones] = useState([]);
  const [selectorProducto, setSelectorProducto] = useState(null);
  const [emitirando, setEmitirando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [mostrarValidadorTransferencia, setMostrarValidadorTransferencia] = useState(false);
  const [transferenciaSeleccionada, setTransferenciaSeleccionada] = useState({ bancoOrigen: null, numeroComprobante: null, monto: null });
  const [mostrarModalManualTransferencia, setMostrarModalManualTransferencia] = useState(false);
  const [manualBanco, setManualBanco] = useState('');
  const [manualBancoOtro, setManualBancoOtro] = useState('');
  const [manualComprobante, setManualComprobante] = useState('');
  const [manualMonto, setManualMonto] = useState('');
  const [condicionPagoPos, setCondicionPagoPos] = useState('CONTADO');
  const [abonoInicial, setAbonoInicial] = useState('');
  const [plazoMeses, setPlazoMeses] = useState('');
  const [numeroCuotas, setNumeroCuotas] = useState('1');
  const [porcentajeInteres, setPorcentajeInteres] = useState('3.76');
  const [totalConIntereses, setTotalConIntereses] = useState(null);
  const [mostrarRegistroCliente, setMostrarRegistroCliente] = useState(false);
  const [registroCliente, setRegistroCliente] = useState({
    tipoIdentificacion: '05',
    numeroIdentificacion: '',
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
  });
  const [registrandoCliente, setRegistrandoCliente] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => { searchRef.current?.focus(); }, []);

  const buscarLive = useCallback(async (q) => {
    if (!q || q.trim().length < 1) { setResultados([]); return; }
    setBuscando(true);
    try {
      const res = await inventarioAPI.escanear(q.trim());
      const d = res.data || {};
      if (d.tipoCoincidencia === 'LISTA_FILTRADA') setResultados(d.productos || []);
      else if (d.tipoCoincidencia === 'SERIE_UNICA' || d.tipoCoincidencia === 'PRODUCTO_EXACTO') setResultados(d.producto ? [d.producto] : []);
      else setResultados([]);
    } catch { setResultados([]); }
    finally { setBuscando(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => buscarLive(busqueda), 250);
    return () => clearTimeout(t);
  }, [busqueda, buscarLive]);

  const agregarProducto = (p, series = []) => {
    setCarrito(prev => {
      const existente = prev.find(i => i.productoId === p.id && JSON.stringify(i.series) === JSON.stringify(series));
      if (existente) {
        return prev.map(i => i.productoId === p.id && JSON.stringify(i.series) === JSON.stringify(series)
          ? { ...i, cantidad: i.cantidad + 1 } : i);
      }
      return [...prev, {
        productoId: p.id,
        codigoProducto: p.codigo || '',
        descripcion: p.nombre || p.descripcion || '',
        cantidad: 1,
        precioUnitarioSinIva: Number(p.precioVentaSinIva) || Number(p.precioUnitario) || 0,
        series,
      }];
    });
    setBusqueda('');
    setResultados([]);
  };

  const agregarConSerie = (p, numeroSerie) => {
    const ya = carrito.some(i => i.series && i.series.includes(numeroSerie));
    if (ya) {
      setMensaje({ tipo: 'error', texto: `Este IMEI/Serie (${numeroSerie}) ya está en el ticket.` });
      return false;
    }
    setCarrito(prev => [...prev, {
      productoId: p.id,
      codigoProducto: p.codigo || '',
      descripcion: p.nombre || p.descripcion || '',
      cantidad: 1,
      precioUnitarioSinIva: Number(p.precioVentaSinIva) || Number(p.precioUnitario) || 0,
      series: [numeroSerie],
    }]);
    return true;
  };

  const ejecutarEscanear = async (termino) => {
    const val = (termino ?? busqueda).trim();
    if (val.length < 3) {
      if (val.length > 0) setMensaje({ tipo: 'error', texto: 'Escanea un código de al menos 3 caracteres.' });
      return;
    }
    setEscaneando(true);
    try {
      const res = await inventarioAPI.escanear(val);
      const d = res.data || {};
      switch (d.tipoCoincidencia) {
        case 'SERIE_UNICA': {
          const ok = agregarConSerie(d.producto, d.serieSeleccionada.numeroSerie);
          if (ok) {
            setBusqueda(''); setResultados([]);
            setMensaje({ tipo: 'ok', texto: `IMEI/Serie ${d.serieSeleccionada.numeroSerie} agregado.` });
          }
          break;
        }
        case 'PRODUCTO_EXACTO': {
          const p = d.producto;
          if (p && !p.requiereSerie) {
            agregarProducto(p, []);
            setMensaje({ tipo: 'ok', texto: `${p.nombre} agregado al ticket.` });
          } else {
            setBusqueda(''); setResultados([]);
            if (p) setSelectorProducto(p);
            setMensaje({ tipo: 'ok', texto: p ? `Selecciona o escanea el IMEI/Serie de ${p.nombre}.` : '' });
          }
          break;
        }
        case 'LISTA_FILTRADA':
          setResultados(d.productos || []);
          break;
        case 'SERIE_NO_DISPONIBLE':
          setBusqueda(''); setResultados([]);
          setMensaje({ tipo: 'error', texto: d.mensaje || 'El IMEI/Serie no está disponible.' });
          break;
        default:
          setBusqueda(''); setResultados([]);
          setMensaje({ tipo: 'error', texto: d.mensaje || 'No se encontro el código escaneado.' });
      }
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.response?.data?.mensaje || e.response?.data?.message || 'Error al escanear.' });
    } finally {
      setEscaneando(false);
      searchRef.current?.focus();
    }
  };

  const onKeyDownScan = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      ejecutarEscanear(e.target.value);
    }
  };

  const seleccionarResultado = (p) => {
    if (p.requiereSerie) {
      setBusqueda(''); setResultados([]);
      setSelectorProducto(p);
    } else {
      agregarProducto(p, []);
    }
  };

  const onSelectorEnter = async (e) => {
    e.preventDefault();
    const p = selectorProducto;
    if (!p) return;
    const v = e.target.value.trim();
    if (v.length < 3) return;
    try {
      const res = await inventarioAPI.buscarSerieImei(v);
      const s = (res.data || []).find(x => x.productoId === p.id && x.estado === 'DISPONIBLE');
      if (!s) { setMensaje({ tipo: 'error', texto: `El IMEI ${v} no está disponible para ${p.nombre}.` }); return; }
      if (agregarConSerie(p, s.numeroSerie)) {
        setSelectorProducto(null); setBusqueda(''); setResultados([]);
        setMensaje({ tipo: 'ok', texto: `IMEI ${s.numeroSerie} agregado.` });
      }
    } catch { setMensaje({ tipo: 'error', texto: 'Error al validar el IMEI.' }); }
  };

  const cargarProforma = async (id) => {
    setCargandoOrden(true);
    try {
      const res = await proformasAPI.obtener(id);
      const d = res.data;
      const detalles = d.detalles || d.detalle || [];
      setCarrito(detalles.map(det => ({
        productoId: det.repuestoId || det.repuesto?.id || det.productoId,
        codigoProducto: det.codigoProducto || det.repuesto?.codigo || '',
        descripcion: det.descripcion || det.repuesto?.nombre || '',
        cantidad: det.cantidad || 1,
        precioUnitarioSinIva: Number(det.precioVentaSinIva ?? det.precioUnitario ?? 0),
        series: (det.seriesAsignadas || det.series || []).map(s => s.numeroSerie || s),
      })));
      if (d.cliente) setCliente({ ...emptyCliente, ...d.cliente });
      setMostrarCargar(false);
    } catch (e) { setMensaje({ tipo: 'error', texto: 'Error al cargar proforma.' }); }
    finally { setCargandoOrden(false); }
  };

  const cargarOrden = async (id) => {
    setCargandoOrden(true);
    try {
      const res = await ordenesAPI.obtener(id);
      const d = res.data;
      const repuestos = d.ordenRepuestos || d.repuestos || d.detalles || [];
      setCarrito(repuestos.map(r => ({
        productoId: r.repuestoId || r.repuesto?.id,
        codigoProducto: r.repuesto?.codigo || '',
        descripcion: r.repuesto?.nombre || r.descripcion || '',
        cantidad: r.cantidad || 1,
        precioUnitarioSinIva: Number(r.precioUnitario || 0),
        series: [],
      })));
      if (d.clienteCedula) {
        setCliente(prev => ({ ...prev, numeroIdentificacion: d.clienteCedula, nombre: d.cliente || prev.nombre, telefono: d.clienteTelefono || '', email: d.clienteEmail || '' }));
      }
      setMostrarCargar(false);
    } catch (e) { setMensaje({ tipo: 'error', texto: 'Error al cargar orden.' }); }
    finally { setCargandoOrden(false); }
  };

  const abrirOpciones = async () => {
    setMostrarCargar(true);
    setOpciones([]);
    try {
      const [p, o] = await Promise.all([proformasAPI.listar(), ordenesAPI.listar()]);
      const pf = (p.data || []).filter(x => x.estado === 'APROBADA' || x.estado === 'FACTURADA');
      const ord = (o.data || []).filter(x => x.estado === 'TERMINADA' || x.estado === 'ENTREGADA');
      setOpciones([...pf.map(x => ({ tipo: 'Proforma', id: x.id, titulo: x.numero || ('Proforma ' + x.id), cliente: x.cliente || '' })),
        ...ord.map(x => ({ tipo: 'Orden', id: x.id, titulo: 'Orden ' + x.id, cliente: x.cliente || '' }))]);
    } catch { setMensaje({ tipo: 'error', texto: 'No se pudieron cargar proformas/órdenes.' }); }
  };

  const quitarLinea = (idx) => setCarrito(prev => prev.filter((_, i) => i !== idx));

  const { subtotal, iva, total } = calcularTotalesCarrito(carrito);

  useEffect(() => {
    if (condicionPagoPos === 'CREDITO') {
      const n = parseInt(numeroCuotas || '1');
      const pct = parseFloat(porcentajeInteres || '3.76') / 100;
      const abono = abonoInicial ? parseFloat(abonoInicial) : 0;
      const va = redondear2(total - abono);
      let cuotaMensual;
      if (pct === 0) {
        cuotaMensual = redondear2(va / n);
      } else {
        const factor = Math.pow(1 + pct, n);
        cuotaMensual = redondear2(va * (pct * factor) / (factor - 1));
      }
      // Tabla para calcular intereses/total reales con ajuste en última cuota
      let saldo = va;
      let sumInteres = 0;
      let sumCuotas = 0;
      for (let k = 1; k <= n; k++) {
        const interes = redondear2(saldo * pct);
        let capital, cuotaTotal;
        if (k === n) {
          capital = saldo;
          cuotaTotal = redondear2(capital + interes);
        } else {
          capital = redondear2(cuotaMensual - interes);
          cuotaTotal = cuotaMensual;
        }
        sumInteres += interes;
        sumCuotas += cuotaTotal;
        saldo = redondear2(saldo - capital);
      }
      const precioCreditoTotal = redondear2(abono + sumCuotas);
      setTotalConIntereses({
        saldo: va,
        valorInteresTotal: redondear2(sumInteres),
        totalConInteres: redondear2(sumCuotas),
        precioContado: total,
        abonoInicial: abono,
        precioCreditoTotal,
        valorCuotaMensual: cuotaMensual,
      });
    } else {
      setTotalConIntereses(null);
    }
  }, [total, condicionPagoPos, numeroCuotas, porcentajeInteres, abonoInicial]);
const esConsumidorFinal = cliente.numeroIdentificacion === '9999999999999' || cliente.tipoIdentificacion === '07';
const excedeLimiteCF = esConsumidorFinal && total > LIMITE_CF;

  const nuevoClienteRapido = () => {
    const ced = window.prompt('Cédula/RUC del cliente:');
    if (!ced) return;
    setCliente(prev => ({ ...prev, tipoIdentificacion: '05', numeroIdentificacion: ced.trim(), nombre: '', telefono: '', email: '', esConsumidorFinal: false }));
  };

  const buscarCliente = async () => {
    if (!cliente.numeroIdentificacion) return;
    try {
      const cedula = cliente.numeroIdentificacion.trim();
      const res = await clientesAPI.listar(cedula);
      const encontrado = (res.data || []).find(c => c.numeroIdentificacion === cedula) || (res.data || [])[0];
      if (encontrado) {
        setCliente({
          tipoIdentificacion: encontrado.tipoIdentificacion || '05',
          numeroIdentificacion: encontrado.numeroIdentificacion,
          nombre: encontrado.nombre || '',
          telefono: encontrado.telefono || '',
          email: encontrado.email || '',
          direccion: encontrado.direccion || '',
          esConsumidorFinal: encontrado.esConsumidorFinal === true,
        });
        setMensaje(null);
      } else {
        setMensaje(null);
        setMostrarRegistroCliente(true);
        setRegistroCliente(prev => ({
          ...prev,
          numeroIdentificacion: cedula,
          tipoIdentificacion: cedula.length === 13 ? '04' : cedula.length === 10 ? '05' : cliente.tipoIdentificacion || '05',
        }));
      }
    } catch { setMensaje({ tipo: 'error', texto: 'Error al buscar cliente.' }); }
  };

  const registrarClienteRapido = async () => {
    if (!registroCliente.numeroIdentificacion || !registroCliente.nombre) {
      setMensaje({ tipo: 'error', texto: 'Cédula/RUC y Nombre son obligatorios.' });
      return;
    }
    setRegistrandoCliente(true);
    try {
      const clienteParaGuardar = {
        tipoIdentificacion: registroCliente.tipoIdentificacion,
        numeroIdentificacion: registroCliente.numeroIdentificacion,
        nombre: registroCliente.nombre,
        telefono: registroCliente.telefono,
        email: registroCliente.email,
        direccion: registroCliente.direccion,
        esConsumidorFinal: registroCliente.numeroIdentificacion === '9999999999999',
      };
      const res = await clientesAPI.crear(clienteParaGuardar);
      const c = res.data;
      setCliente({
        tipoIdentificacion: c.tipoIdentificacion || '05',
        numeroIdentificacion: c.numeroIdentificacion,
        nombre: c.nombre,
        telefono: c.telefono || '',
        email: c.email || '',
        direccion: c.direccion || '',
        esConsumidorFinal: c.esConsumidorFinal === true,
      });
      setMostrarRegistroCliente(false);
      setRegistroCliente({
        tipoIdentificacion: '05',
        numeroIdentificacion: '',
        nombre: '',
        telefono: '',
        email: '',
        direccion: '',
      });
      addToast({ title: 'Cliente registrado', description: `${c.nombre} ha sido agregado al sistema`, variant: 'success' });
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.response?.data?.message || e.response?.data || 'No se pudo registrar el cliente' });
    } finally {
      setRegistrandoCliente(false);
    }
  };

  const handleValidarTransferencia = (data) => {
    setTransferenciaSeleccionada({ bancoOrigen: data.bancoOrigen || null, numeroComprobante: data.numeroComprobante || null, monto: data.montoTransferido ?? null });
    setMostrarValidadorTransferencia(false);
    setMensaje({
      tipo: 'ok',
      texto: `Transferencia validada: ${data.numeroComprobante} - ${data.bancoOrigen} - $${data.montoTransferido?.toFixed(2)}`,
    });
  };

  const confirmarTransferenciaManual = () => {
    const banco = manualBanco === 'Otro' && manualBancoOtro.trim() ? manualBancoOtro.trim() : manualBanco;
    if (!banco || !manualComprobante.trim()) {
      setMensaje({ tipo: 'error', texto: 'Banco y comprobante son obligatorios.' });
      return;
    }
    const monto = parseFloat(manualMonto);
    if (!monto || monto <= 0) {
      setMensaje({ tipo: 'error', texto: 'El monto es obligatorio y debe ser mayor a 0.' });
      return;
    }
    const totalVenta = condicionPagoPos === 'CREDITO' && totalConIntereses ? totalConIntereses.precioCreditoTotal : total;
    if (Math.abs(monto - totalVenta) > 0.01) {
      setMensaje({ tipo: 'error', texto: `El monto del comprobante ($${monto.toFixed(2)}) no coincide con el total de la venta ($${totalVenta.toFixed(2)}).` });
      return;
    }
    setTransferenciaSeleccionada({ bancoOrigen: banco, numeroComprobante: manualComprobante.trim(), monto });
    setManualBanco(''); setManualBancoOtro(''); setManualComprobante(''); setManualMonto('');
    setMostrarModalManualTransferencia(false);
    setMensaje({ tipo: 'ok', texto: `Transferencia registrada: ${banco} — Comp. #${manualComprobante.trim()} — $${monto.toFixed(2)}` });
  };

  const emitir = async () => {
    if (carrito.length === 0) { setMensaje({ tipo: 'error', texto: 'El carrito está vacío.' }); return; }
    // Reglas de Consumidor Final (Ecuador)
    const esCF = cliente.numeroIdentificacion === '9999999999999' || cliente.tipoIdentificacion === '07';
    if (esCF && condicionPagoPos === 'CREDITO') {
      setMensaje({ tipo: 'error', texto: 'Consumidor Final no puede comprar a Crédito. Use Contado.' });
      return;
    }
    if (esCF && condicionPagoPos === 'CONTADO' && total > LIMITE_CF) {
      setMensaje({ tipo: 'error', texto: 'Consumidor Final no puede superar $50.00 en Contado. Registre Cédula/RUC del cliente.' });
      return;
    }
    setEmitirando(true);
    try {
      const payload = {
        tipoIdentificacion: cliente.tipoIdentificacion || '07',
        numeroIdentificacion: cliente.numeroIdentificacion,
        nombreCliente: cliente.nombre,
        telefono: cliente.telefono,
        email: cliente.email,
        formaPagoSri: formaPago,
        condicionPago: condicionPagoPos,
        abonoInicial: condicionPagoPos === 'CREDITO' && abonoInicial ? parseFloat(abonoInicial) : null,
        plazoMeses: condicionPagoPos === 'CREDITO' ? parseInt(numeroCuotas || '1') : null,
        numeroCuotas: condicionPagoPos === 'CREDITO' ? parseInt(numeroCuotas || '1') : null,
        porcentajeInteres: condicionPagoPos === 'CREDITO' ? parseFloat(porcentajeInteres || '3.76') : null,
        numeroComprobanteTransferencia: formaPago === '20' ? transferenciaSeleccionada?.numeroComprobante || null : null,
        bancoOrigenTransferencia: formaPago === '20' ? transferenciaSeleccionada?.bancoOrigen || null : null,
        montoTransferencia: formaPago === '20' ? transferenciaSeleccionada?.monto ?? null : null,
        items: carrito.map(i => ({ productoId: i.productoId, codigoProducto: i.codigoProducto, descripcion: i.descripcion, cantidad: i.cantidad, precioUnitarioSinIva: i.precioUnitarioSinIva, descuentoUsd: 0, seriesImeis: i.series })),
        usuarioEmisor: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).nombre : 'POS',
      };
      const res = await facturaAPI.emitir(payload);
      const factura = res.data;
      setMensaje({ tipo: 'ok', texto: `Factura ${factura.numeroFacturaCompleto} emitida. Total: $${formatear2(totalConIntereses?.precioCreditoTotal ?? total)}` });
      setCarrito([]);
      setCliente({ tipoIdentificacion: '05', numeroIdentificacion: '', nombre: '', telefono: '', email: '', direccion: '' });
      setCondicionPagoPos('CONTADO');
      setAbonoInicial('');
      setPlazoMeses('');
      setTransferenciaSeleccionada(null);
      await abrirPdf(factura.id);
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.response?.data?.message || e.message });
    } finally { setEmitirando(false); }
  };

  const abrirPdf = async (id) => {
    try {
      const { blob } = await fetchPdfBlob(facturaAPI.pdf(id));
      const url = URL.createObjectURL(blob);
      const w = window.open('', '_blank');
      if (w) { w.document.write(`<iframe src="${url}" width="100%" height="100%"></iframe>`); w.document.close(); }
      else { alert('Permite pop-ups para ver el PDF.'); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { setMensaje({ tipo: 'error', texto: e.message }); }
  };

  return (
    <div className="p-4 md:p-6 bg-slate-900 text-slate-100 min-h-screen pt-24">
      <div className="flex items-center gap-3 mb-4">
        <ShoppingCart className="w-6 h-6 text-emerald-400" />
        <h1 className="text-xl font-bold">Punto de Venta (POS)</h1>
        <button onClick={abrirOpciones} className="ml-auto flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 text-sm">
          <FileText className="w-4 h-4" /> Cargar desde Orden / Proforma
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Panel izquierdo: búsqueda / escáner omnicanal */}
        <div className="lg:col-span-1 space-y-3">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                ref={searchRef}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={onKeyDownScan}
                placeholder="Escanea IMEI, Serie, Código (SOP0001), SKU o busca por nombre..."
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm"
                autoFocus
                spellCheck={false}
                autoComplete="off"
              />
              {escaneando && <Loader2 className="w-4 h-4 animate-spin" />}
            </div>
            <div className="text-[10px] text-slate-500 mb-1">Enter para escanear • clic para seleccionar</div>
            {resultados.length > 0 && (
              <div className="grid grid-cols-1 gap-1 max-h-72 overflow-auto border border-slate-700 rounded mt-1">
                {resultados.map(p => (
                  <button key={p.id} onClick={() => seleccionarResultado(p)} className="w-full text-left px-3 py-2 hover:bg-slate-700 border-t border-slate-800 first:border-t-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{p.nombre}</span>
                      <span className="text-xs text-slate-400 font-mono">{p.codigo || p.sku || ''}</span>
                    </div>
                    <div className="text-xs text-emerald-300">${formatear2(p.precioVentaSinIva ?? p.precioUnitario)} · Stock: {p.stock} {p.requiereSerie ? `· IMEI (${(p.seriesDisponibles || []).length})` : ''}</div>
                  </button>
                ))}
              </div>
            )}
            {busqueda.trim().length > 0 && resultados.length === 0 && !escaneando && !buscando && (
              <div className="text-xs text-slate-400 mt-1">Sin coincidencias. Presiona Enter para escanear.</div>
            )}
          </div>
        </div>

        {/* Panel derecho: cliente + carrito + cobro */}
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-xs text-slate-400">Cliente (Cédula/RUC)</label>
              <div className="flex gap-1">
                <input value={cliente.numeroIdentificacion} onChange={(e) => { const v = e.target.value; setCliente(prev => ({ ...prev, numeroIdentificacion: v, tipoIdentificacion: v === '9999999999999' ? '07' : v.length === 13 ? '04' : v.length === 10 ? '05' : prev.tipoIdentificacion, esConsumidorFinal: v === '9999999999999' })); }} className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-mono" placeholder="9999999999999" />
                <Button onClick={buscarCliente} className="text-xs px-2">Buscar</Button>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Nombre</label>
              <input value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" placeholder="CONSUMIDOR FINAL" />
            </div>
            <div className="flex gap-1">
              <Button onClick={() => setCliente({ ...emptyCliente, esConsumidorFinal: true })} className="text-xs flex-1" variant="outline">CF Rápido</Button>
            </div>
          </div>

          {excedeLimiteCF && (
            <div className="flex items-center gap-2 p-2 bg-rose-900/30 border border-rose-500/40 rounded text-xs text-rose-200">
              <AlertCircle className="w-4 h-4" /> Consumidor Final excede $50.00. Registre Cédula/RUC para emitir.
            </div>
          )}
          {mensaje && (
            <div className={`flex items-center justify-between gap-2 p-2 rounded text-xs ${mensaje.tipo === 'ok' ? 'bg-emerald-900/30 border border-emerald-500/40 text-emerald-200' : 'bg-rose-900/30 border border-rose-500/40 text-rose-200'}`}>
              <span>{mensaje.texto}</span>
              <button onClick={() => setMensaje(null)} className="ml-auto"><X className="w-3 h-3" /></button>
            </div>
          )}

          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left text-slate-400">Producto / IMEIs</th>
                  <th className="px-3 py-2 text-center text-slate-400">Cant.</th>
                  <th className="px-3 py-2 text-right text-slate-400">P. Unit.</th>
                  <th className="px-3 py-2 text-right text-slate-400">Subtotal</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {carrito.length === 0 && (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">Carrito vacío. Busca un producto o escanea un IMEI.</td></tr>
                )}
                {carrito.map((it, idx) => (
                  <tr key={idx} className="border-t border-slate-800">
                    <td className="px-3 py-2">
                      <div className="text-slate-200">{it.descripcion}</div>
                      <div className="text-[10px] font-mono text-slate-400">{it.codigoProducto}</div>
                      {it.series.length > 0 && (
                        <div className="text-[10px] text-amber-300 font-mono">IMEIs: {it.series.join(', ')}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="number" min="1" value={it.cantidad} onChange={(e) => setCarrito(prev => prev.map((x, i) => i === idx ? { ...x, cantidad: Math.max(1, Number(e.target.value) || 1) } : x))} className="w-14 bg-slate-900 border border-slate-700 rounded text-center px-1 py-1" />
                    </td>
                    <td className="px-3 py-2 text-right text-slate-300">${formatear2(it.precioUnitarioSinIva)}</td>
                    <td className="px-3 py-2 text-right text-emerald-300">${formatear2(it.precioUnitarioSinIva * it.cantidad)}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => quitarLinea(idx)} className="text-rose-400 hover:text-rose-300"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-xs text-slate-400">Forma de pago (SRI)</label>
              <select value={formaPago} onChange={(e) => setFormaPago(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm">
                <option value="01">Efectivo</option>
                <option value="19">Tarjeta Crédito</option>
                <option value="16">Tarjeta Débito</option>
                <option value="20">Transferencia/Otros</option>
              </select>
              {formaPago === '20' && (
                <div className="mt-2 space-y-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setMostrarValidadorTransferencia(true)}
                      className="flex-1 px-3 py-2 text-xs text-blue-400 bg-blue-600/10 border border-blue-500/30 rounded hover:bg-blue-600/20 hover:text-blue-300 transition-colors flex items-center justify-center gap-1"
                    >
                      <Phone className="w-3 h-3" /> 🤖 Validar con IA
                    </button>
                    <button
                      onClick={() => { setManualBanco(''); setManualBancoOtro(''); setManualComprobante(''); setMostrarModalManualTransferencia(true); }}
                      className="flex-1 px-3 py-2 text-xs text-indigo-400 bg-indigo-600/10 border border-indigo-500/30 rounded hover:bg-indigo-600/20 hover:text-indigo-300 transition-colors flex items-center justify-center gap-1"
                    >
                      <Mail className="w-3 h-3" /> ✍️ Ingreso Manual
                    </button>
                  </div>
                  {transferenciaSeleccionada && (
                    <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200">
                      <span>
                        🏦 {transferenciaSeleccionada.bancoOrigen} — Comp. #{transferenciaSeleccionada.numeroComprobante}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => { setManualBanco(transferenciaSeleccionada.bancoOrigen || ''); setManualComprobante(transferenciaSeleccionada.numeroComprobante || ''); setMostrarModalManualTransferencia(true); }}
                          className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setTransferenciaSeleccionada(null)}
                          className="px-2 py-1 text-xs text-rose-400 hover:text-rose-300"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {/* Condición de Pago: Contado / Crédito */}
              <div className="mt-3">
                <label className="text-xs text-slate-400 block mb-1">Condición de Pago</label>
                <select
                  value={condicionPagoPos}
                  onChange={(e) => setCondicionPagoPos(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
                >
                  <option value="CONTADO">Contado</option>
                  <option value="CREDITO">Crédito</option>
                </select>
                {condicionPagoPos === 'CREDITO' && (
                  <div className="mt-2">
                    <label className="text-xs text-slate-400 block mb-1">Abono Inicial ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={abonoInicial}
                      onChange={(e) => setAbonoInicial(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
                      placeholder="0.00"
                    />
                  </div>
                )}
                {condicionPagoPos === 'CREDITO' && (
                  <div className="mt-2">
                    <label className="text-xs text-slate-400 block mb-1">Cuotas (meses)</label>
                    <select
                      value={numeroCuotas}
                      onChange={(e) => setNumeroCuotas(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
                    >
                      <option value="1">1 mes</option>
                      <option value="3">3 meses</option>
                      <option value="6">6 meses</option>
                      <option value="9">9 meses</option>
                      <option value="12">12 meses</option>
                    </select>
                  </div>
                )}
                {condicionPagoPos === 'CREDITO' && (
                  <div className="mt-2">
                    <label className="text-xs text-slate-400 block mb-1">Interés (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={porcentajeInteres}
                      onChange={(e) => setPorcentajeInteres(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
                    />
                  </div>
                )}
                {condicionPagoPos === 'CREDITO' && totalConIntereses && (
                  <div className="mt-3 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-bold text-amber-400 uppercase">Resumen Financiamiento</span>
                    </div>
                    <div className="text-xs space-y-1 text-slate-400">
                      <div className="flex justify-between">
                        <span>Precio Contado (Inc. IVA 15%):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.precioContado)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Entrada / Abono Inicial:</span>
                        <span className="font-mono">-${formatear2(totalConIntereses.abonoInicial)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Saldo a Financiar (V.A.):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.saldo)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Interés Total ({porcentajeInteres}% mensual):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.valorInteresTotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-400">
                        <span>Precio Crédito Total (Entrada + Cuotas):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.precioCreditoTotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-blue-400 mt-1 pt-1 border-t border-slate-700">
                        <span>Cuota Mensual ({numeroCuotas} meses):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.valorCuotaMensual)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Subtotal (15%)</div>
              <div className="font-mono">${formatear2(subtotal)}</div>
              <div className="text-xs text-slate-400">IVA (15%)</div>
              <div className="font-mono">${formatear2(iva)}</div>
              {condicionPagoPos === 'CREDITO' && totalConIntereses && totalConIntereses.valorInteresTotal > 0 && (
                <>
                  <div className="text-xs text-slate-400">Financiamiento / Interés (0%)</div>
                  <div className="font-mono">${formatear2(totalConIntereses.valorInteresTotal)}</div>
                  <div className="text-xs font-bold text-amber-400">TOTAL CRÉDITO:</div>
                  <div className="font-mono font-bold text-emerald-300">${formatear2(redondear2(subtotal + iva + totalConIntereses.valorInteresTotal))}</div>
                </>
              )}
              {!(condicionPagoPos === 'CREDITO' && totalConIntereses && totalConIntereses.valorInteresTotal > 0) && (
                <>
                  <div className="text-xs text-slate-400">TOTAL</div>
                  <div className="font-mono text-emerald-300">${totalConIntereses ? formatear2(totalConIntereses.precioCreditoTotal) : formatear2(total)}</div>
                </>
              )}
            </div>
            <div className="flex md:justify-end">
              <Button onClick={emitir} disabled={emitirando || excedeLimiteCF || (condicionPagoPos === 'CREDITO' && abonoInicial !== '' && isNaN(parseFloat(abonoInicial)))} className="w-full md:w-auto">
                {emitirando ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Emitiendo...</> : <><Receipt className="w-4 h-4 mr-1" /> Emitir Factura y Abrir PDF</>}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {selectorProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold">Seleccionar IMEI / Serie</h3>
              <button onClick={() => setSelectorProducto(null)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs text-slate-400 mb-2">{selectorProducto.nombre} · {selectorProducto.codigo} · {selectorProducto.stock} en stock</div>
            <input
              autoFocus
              placeholder="Escanea o escribe un IMEI de este producto..."
              onKeyDown={onSelectorEnter}
              className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm font-mono mb-2"
              spellCheck={false}
              autoComplete="off"
            />
            <div className="max-h-64 overflow-auto border border-slate-700 rounded">
              {(selectorProducto.seriesDisponibles || []).map(s => (
                <button key={s} onClick={() => { if (agregarConSerie(selectorProducto, s)) { setSelectorProducto(null); setBusqueda(''); setResultados([]); setMensaje({ tipo: 'ok', texto: `IMEI ${s} agregado.` }); } }} className="w-full text-left px-3 py-2 hover:bg-slate-700 border-t border-slate-800 first:border-t-0 font-mono text-xs">
                  {s}
                </button>
              ))}
              {(selectorProducto.seriesDisponibles || []).length === 0 && (
                <div className="px-3 py-3 text-xs text-amber-300">No hay series disponibles registradas. Escanea un IMEI.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {mostrarCargar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900 shadow-2xl w-full max-w-lg p-5 max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Cargar desde Orden / Proforma</h3>
              <button onClick={() => setMostrarCargar(false)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            {cargandoOrden && <div className="text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Cargando...</div>}
            <div className="space-y-2">
              {opciones.map(o => (
                <button key={o.tipo + o.id} onClick={() => o.tipo === 'Proforma' ? cargarProforma(o.id) : cargarOrden(o.id)} className="w-full text-left px-3 py-2 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700">
                  <div className="text-xs text-slate-400">{o.tipo}</div>
                  <div className="text-sm">{o.titulo}</div>
                  {o.cliente && <div className="text-xs text-slate-400">{o.cliente}</div>}
                </button>
              ))}
              {opciones.length === 0 && !cargandoOrden && <div className="text-slate-400 text-sm">No hay proformas aprobadas ni órdenes terminadas.</div>}
            </div>
          </div>
        </div>
      )}

      {mostrarValidadorTransferencia && (
        <ValidadorTransferenciaModal
          isOpen={mostrarValidadorTransferencia}
          onClose={() => setMostrarValidadorTransferencia(false)}
          onValidar={handleValidarTransferencia}
          montoEsperado={total}
        />
      )}

      {mostrarRegistroCliente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-blue-400" /> Registrar Cliente
              </h3>
              <button onClick={() => setMostrarRegistroCliente(false)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              El cliente <span className="text-slate-200 font-mono">{registroCliente.numeroIdentificacion}</span> no existe. Complete los datos para registrarlo.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Tipo de identificación</label>
                <select
                  value={registroCliente.tipoIdentificacion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, tipoIdentificacion: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                >
                  <option value="05">Cédula (05)</option>
                  <option value="04">RUC (04)</option>
                  <option value="07">Consumidor Final (07)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Cédula / RUC</label>
                <input
                  value={registroCliente.numeroIdentificacion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, numeroIdentificacion: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm font-mono"
                  placeholder="9999999999999"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Nombres y Apellidos / Razón Social</label>
                <input
                  value={registroCliente.nombre}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, nombre: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="Juan Pérez"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Teléfono</label>
                <input
                  value={registroCliente.telefono}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, telefono: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="0999999999"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Email</label>
                <input
                  value={registroCliente.email}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, email: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="cliente@correo.com"
                />
                <Mail className="w-3 h-3 text-slate-500" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Dirección</label>
                <input
                  value={registroCliente.direccion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, direccion: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="Av. Siempre Viva 123"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMostrarRegistroCliente(false)}
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm"
                >
                  Cancelar
                </button>
                <Button
                  onClick={registrarClienteRapido}
                  disabled={registrandoCliente}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {registrandoCliente ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Registrar Cliente
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mostrarModalManualTransferencia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" /> Ingreso Manual de Transferencia
              </h3>
              <button onClick={() => setMostrarModalManualTransferencia(false)} className="text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Banco Origen</label>
                <select
                  value={manualBanco}
                  onChange={(e) => setManualBanco(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                >
                  <option value="">Selecciona un banco...</option>
                  <option value="Banco Pichincha">Banco Pichincha</option>
                  <option value="Banco Guayaquil">Banco Guayaquil</option>
                  <option value="Produbanco">Produbanco</option>
                  <option value="Banco del Pacífico">Banco del Pacífico</option>
                  <option value="Cooperativa JEP">Cooperativa JEP</option>
                  <option value="DeUna">DeUna</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              {manualBanco === 'Otro' && (
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Especifica el banco</label>
                  <input
                    value={manualBancoOtro}
                    onChange={(e) => setManualBancoOtro(e.target.value)}
                    placeholder="Ej. Banco Internacional"
                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="text-xs text-slate-400 block mb-1">N° de Comprobante / Referencia</label>
                <input
                  type="text"
                  placeholder="Ej. 122566589"
                  value={manualComprobante}
                  onChange={(e) => setManualComprobante(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Monto de la Transferencia ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ej. 402.26"
                  value={manualMonto}
                  onChange={(e) => setManualMonto(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm font-mono text-right"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMostrarModalManualTransferencia(false)}
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm"
                >
                  Cancelar
                </button>
                <Button
                  onClick={confirmarTransferenciaManual}
                  disabled={!manualComprobante.trim()}
                  className="flex-1 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirmar Datos
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}