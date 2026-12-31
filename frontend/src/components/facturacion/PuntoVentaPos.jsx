import React, { useState, useEffect, useRef, useCallback } from 'react';
import { facturaAPI, inventarioAPI, repuestosAPI, proformasAPI, ordenesAPI, iaAPI } from '../../services/api';
import { clientesAPI } from '../../services/api';
import { Button } from '../ui';
import { useToast } from '../../components/ui/Toast';
import { Search, ShoppingCart, UserPlus, FileText, Receipt, Trash2, Loader2, AlertCircle, X, Phone, CreditCard, CheckCircle2, Save, Mail, DollarSign, Banknote, Plus, Users } from 'lucide-react';
import { fetchPdfBlob } from '../../utils/pdfDownloader';
import { formatear2, calcularTotalesCarrito, redondear2, calcularTotalConIva15 } from '../../utils/finanzasErp';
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
  const [recibido, setRecibido] = useState('');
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

  const esEfectivoContado = formaPago === '01' && condicionPagoPos === 'CONTADO';
  const recibidoNum = parseFloat(recibido) || 0;
  const cambio = redondear2(recibidoNum - total);

  const aplicarBillete = (monto) => {
    const actual = parseFloat(recibido) || 0;
    setRecibido(formatear2(actual + monto));
  };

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
      setRecibido('');
      await abrirPdf(factura.id);
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.response?.data?.message || e.message });
    } finally { setEmitirando(false); }
  };

  const abrirPdf = async (id) => {
    try {
      const { blob } = await fetchPdfBlob(facturaAPI.pdf(id) + '?t=' + Date.now());
      const url = URL.createObjectURL(blob);
      const w = window.open(url, '_blank');
      if (!w) { alert('Permite pop-ups para ver el PDF.'); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { setMensaje({ tipo: 'error', texto: e.message }); }
  };

  const inputCls = 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors';
  const selectCls = 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors';
  const cardCls = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm';
  const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 uppercase tracking-wider';

  return (
    <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white min-h-screen pt-3 px-5 pb-6">
      <div className="flex items-center gap-3 mb-4">
        <ShoppingCart className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
        <h1 className="text-xl font-bold">Punto de Venta (POS)</h1>
        <button onClick={abrirOpciones} className="ml-auto flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-700 text-sm text-slate-700 dark:text-slate-300">
          <FileText className="w-4 h-4" /> Cargar desde Orden / Proforma
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Izquierda: Escáner láser + Catálogo rápido en stock */}
        <div className="lg:col-span-5 space-y-3">
          <div className={`${cardCls} p-3`}>
            <div className="flex items-center gap-2 mb-3">
              <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <input
                ref={searchRef}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={onKeyDownScan}
                placeholder="Escanea IMEI, Serie o Código (SOP0001)..."
                className={`flex-1 ${inputCls}`}
                autoFocus
                spellCheck={false}
                autoComplete="off"
              />
              {escaneando && <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-500 mb-2">Enter para escanear • clic en una tarjeta para agregar al ticket</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[58vh] overflow-y-auto pr-1">
              {resultados.length > 0 ? (
                resultados.map((p) => {
                  const precioSinIva = Number(p.precioVentaSinIva ?? p.precioUnitario ?? 0);
                  return (
                    <button
                      key={p.id}
                      onClick={() => seleccionarResultado(p)}
                      className="flex flex-col gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-900/50 hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{p.codigo || p.sku || 'SOP…'}</span>
                        {p.requiereSerie && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/50">IMEI</span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.nombre || p.descripcion || 'Producto'}</div>
                      <div className="flex items-center gap-1 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                          {p.requiereSerie ? 'Serializado IMEI' : `Stock: ${p.stock ?? 0}`}
                        </span>
                      </div>
                      <div className="mt-1 flex items-end gap-1">
                        <span className="text-xs text-slate-500 dark:text-slate-500">con IVA 15%</span>
                        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">${formatear2(calcularTotalConIva15(precioSinIva))}</span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="col-span-2 flex flex-col items-center justify-center py-6 text-center">
                  <ShoppingCart className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
                  <p className="text-xs text-slate-500 dark:text-slate-500">Catálogo de productos</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 max-w-xs">Escribe un código, IMEI o nombre para filtrar los ítems en stock.</p>
                </div>
              )}
            </div>
            {busqueda.trim().length > 0 && resultados.length === 0 && !escaneando && !buscando && (
              <div className="text-xs text-slate-500 dark:text-slate-500 mt-2 text-center">Sin coincidencias. Presiona Enter para escanear.</div>
            )}
          </div>
        </div>

        {/* Derecha: Cliente, Carrito y Cobro */}
        <div className="lg:col-span-7 space-y-3">
          {/* Bloque Cliente */}
          <div className={`${cardCls} p-3`}>
            <div className="flex items-end gap-2 mb-3">
              <div className="flex-1 min-w-0">
                <label className={labelCls}>Cédula / RUC</label>
                <div className="flex gap-2">
                  <input
                    value={cliente.numeroIdentificacion}
                    onChange={(e) => {
                      const v = e.target.value;
                      setCliente(prev => ({
                        ...prev,
                        numeroIdentificacion: v,
                        tipoIdentificacion: v === '9999999999999' ? '07' : v.length === 13 ? '04' : v.length === 10 ? '05' : prev.tipoIdentificacion,
                        esConsumidorFinal: v === '9999999999999',
                      }));
                    }}
                    className={inputCls}
                    placeholder="9999999999999"
                  />
                  <button onClick={buscarCliente} className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors dark:bg-slate-700 dark:hover:bg-slate-600">
                    <Search className="w-4 h-4 mr-1.5" /> Buscar
                  </button>
                </div>
              </div>
              <Button onClick={() => setCliente({ ...emptyCliente, esConsumidorFinal: true })} variant="outline" size="sm">CF Rápido</Button>
              <button onClick={() => setMostrarRegistroCliente(true)} className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5">
                <UserPlus className="w-4 h-4" /> + Cliente
              </button>
            </div>
            {cliente.nombre && (
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded border border-slate-200/50 dark:border-slate-700/50">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{cliente.nombre}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-500">· {cliente.numeroIdentificacion}</span>
              </div>
            )}
            {excedeLimiteCF && (
              <div className="mt-3 flex items-center gap-2 p-2 bg-rose-900/30 border border-rose-500/40 rounded text-xs text-rose-200">
                <AlertCircle className="w-4 h-4" /> Consumidor Final excede $50.00. Registre Cédula/RUC para emitir.
              </div>
            )}
          </div>

          {mensaje && (
            <div className={`flex items-center justify-between gap-2 p-2 rounded text-xs ${mensaje.tipo === 'ok' ? 'bg-emerald-900/30 border border-emerald-500/40 text-emerald-200' : 'bg-rose-900/30 border border-rose-500/40 text-rose-200'}`}>
              <span>{mensaje.texto}</span>
              <button onClick={() => setMensaje(null)} className="ml-auto"><X className="w-3 h-3" /></button>
            </div>
          )}

          {/* Carrito */}
          <div className={`${cardCls} overflow-hidden`}>
            {carrito.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4 text-slate-400 dark:text-slate-500">
                  <ShoppingCart className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Carrito vacío</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Escanea un IMEI con el lector o selecciona un producto del catálogo izquierdo
                </p>
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">Producto / IMEIs</th>
                    <th className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">Cant.</th>
                    <th className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">P. Unit.</th>
                    <th className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">Subtotal</th>
                    <th className="px-3 py-2 text-slate-800 dark:text-slate-100"></th>
                  </tr>
                </thead>
                <tbody>
                  {carrito.map((it, idx) => (
                    <tr key={idx} className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-100">
                        <div className="text-slate-900 dark:text-white">{it.descripcion}</div>
                        <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400">{it.codigoProducto}</div>
                        {it.series.length > 0 && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">IMEIs: {it.series.join(', ')}</div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" min="1" value={it.cantidad} onChange={(e) => setCarrito(prev => prev.map((x, i) => i === idx ? { ...x, cantidad: Math.max(1, Number(e.target.value) || 1) } : x))} className="w-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-center px-1 py-1" />
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-300">${formatear2(it.precioUnitarioSinIva)}</td>
                      <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">${formatear2(it.precioUnitarioSinIva * it.cantidad)}</td>
                      <td className="px-3 py-2 text-center">
                        <button onClick={() => quitarLinea(idx)} className="text-rose-600 dark:text-rose-400 hover:text-rose-300"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Medio de pago y condición */}
          <div className={`${cardCls} p-3 grid grid-cols-1 md:grid-cols-2 gap-3`}>
            <div className="md:col-span-1">
              <label className={labelCls}>Forma de pago (SRI)</label>
              <select value={formaPago} onChange={(e) => setFormaPago(e.target.value)} className={selectCls}>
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
                    <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white">
                      <span>
                        🏦 {transferenciaSeleccionada.bancoOrigen} — Comp. #{transferenciaSeleccionada.numeroComprobante}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => { setManualBanco(transferenciaSeleccionada.bancoOrigen || ''); setManualComprobante(transferenciaSeleccionada.numeroComprobante || ''); setMostrarModalManualTransferencia(true); }}
                          className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-200"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setTransferenciaSeleccionada(null)}
                          className="px-2 py-1 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-300"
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
                <label className={labelCls}>Condición de Pago</label>
                <select
                  value={condicionPagoPos}
                  onChange={(e) => setCondicionPagoPos(e.target.value)}
                  className={selectCls}
                >
                  <option value="CONTADO">Contado</option>
                  <option value="CREDITO">Crédito</option>
                </select>
                {condicionPagoPos === 'CREDITO' && (
                  <div className="mt-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Abono Inicial ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={abonoInicial}
                      onChange={(e) => setAbonoInicial(e.target.value)}
                      className={inputCls}
                      placeholder="0.00"
                    />
                  </div>
                )}
                {condicionPagoPos === 'CREDITO' && (
                  <div className="mt-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Cuotas (meses)</label>
                    <select
                      value={numeroCuotas}
                      onChange={(e) => setNumeroCuotas(e.target.value)}
                      className={selectCls}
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
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Interés (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={porcentajeInteres}
                      onChange={(e) => setPorcentajeInteres(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                )}
                {condicionPagoPos === 'CREDITO' && totalConIntereses && (
                  <div className="mt-3 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase">Resumen Financiamiento</span>
                    </div>
                    <div className="text-xs space-y-1 text-slate-600 dark:text-slate-400">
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
                      <div className="flex justify-between font-bold text-emerald-700 dark:text-emerald-400">
                        <span>Precio Crédito Total (Entrada + Cuotas):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.precioCreditoTotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-sky-700 dark:text-sky-400 mt-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span>Cuota Mensual ({numeroCuotas} meses):</span>
                        <span className="font-mono">${formatear2(totalConIntereses.valorCuotaMensual)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Calculadora de cambio / Total destacado */}
            <div className="md:col-span-1 space-y-2">
              {esEfectivoContado && (
                <div className={`${cardCls} p-3`}>
                  <div className="flex items-center justify-between mb-3">
                    <label className={labelCls}>Efectivo recibido</label>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">solo contado</span>
                  </div>
                  <div className="flex gap-1 mb-3">
                    <button
                      onClick={() => setRecibido(formatear2(total))}
                      disabled={total === 0}
                      className="flex-1 px-2 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-semibold hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50 transition-colors disabled:opacity-50"
                    >
                      Exacto
                    </button>
                    {[10, 20, 50, 100].map((m) => (
                      <button
                        key={m}
                        onClick={() => aplicarBillete(m)}
                        className="flex-1 px-2 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                      >
                        $ {m}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={recibido}
                      onChange={(e) => setRecibido(e.target.value)}
                      placeholder="0.00"
                      className={`flex-1 ${inputCls}`}
                    />
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Cambio / Vuelto</span>
                      <span className={`text-sm font-bold ${cambio >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        $ {formatear2(cambio)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div className={`${cardCls} p-4 bg-slate-900 dark:bg-slate-800 border border-slate-700 dark:border-slate-600 shadow-lg shadow-emerald-950/20`}>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500">
                    <span>Subtotal</span>
                    <span>${formatear2(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500">
                    <span>IVA (15%)</span>
                    <span>${formatear2(iva)}</span>
                  </div>
                  {condicionPagoPos === 'CREDITO' && totalConIntereses && totalConIntereses.valorInteresTotal > 0 && (
                    <>
                      <div className="flex justify-between text-xs text-amber-600 dark:text-amber-400">
                        <span>Financiamiento / Interés</span>
                        <span>${formatear2(totalConIntereses.valorInteresTotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-amber-700 dark:text-amber-400 pt-1 border-t border-amber-900/30">
                        <span>TOTAL CRÉDITO</span>
                        <span className="text-lg">${formatear2(redondear2(subtotal + iva + totalConIntereses.valorInteresTotal))}</span>
                      </div>
                    </>
                  )}
                  {! (condicionPagoPos === 'CREDITO' && totalConIntereses && totalConIntereses.valorInteresTotal > 0) && (
                    <div className="flex justify-between pt-2 border-t border-slate-700/50">
                      <span className="text-sm font-bold text-white dark:text-white">TOTAL</span>
                      <span className="text-2xl font-bold text-emerald-400">${formatear2(total)}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={emitir}
                  disabled={emitirando || excedeLimiteCF || (condicionPagoPos === 'CREDITO' && abonoInicial !== '' && isNaN(parseFloat(abonoInicial)))}
                  className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-950/25 transition-colors px-4 py-3 rounded-lg text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {emitirando ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Emitiendo...</>
                  ) : (
                    <><Receipt className="w-4 h-4" /> 🖨️ Emitir Factura y Abrir PDF</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectorProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold">Seleccionar IMEI / Serie</h3>
              <button onClick={() => setSelectorProducto(null)} className="text-slate-600 dark:text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mb-2">{selectorProducto.nombre} · {selectorProducto.codigo} · {selectorProducto.stock} en stock</div>
            <input
              autoFocus
              placeholder="Escanea o escribe un IMEI de este producto..."
              onKeyDown={onSelectorEnter}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono mb-2"
              spellCheck={false}
              autoComplete="off"
            />
            <div className="max-h-64 overflow-auto border border-slate-200 dark:border-slate-700 rounded">
              {(selectorProducto.seriesDisponibles || []).map(s => (
                <button key={s} onClick={() => { if (agregarConSerie(selectorProducto, s)) { setSelectorProducto(null); setBusqueda(''); setResultados([]); setMensaje({ tipo: 'ok', texto: `IMEI ${s} agregado.` }); } }} className="w-full text-left px-3 py-2 hover:bg-slate-700 border-t border-slate-200 dark:border-slate-800 first:border-t-0 font-mono text-xs">
                  {s}
                </button>
              ))}
              {(selectorProducto.seriesDisponibles || []).length === 0 && (
                <div className="px-3 py-3 text-xs text-amber-700 dark:text-amber-400">No hay series disponibles registradas. Escanea un IMEI.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {mostrarCargar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-lg p-5 max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Cargar desde Orden / Proforma</h3>
              <button onClick={() => setMostrarCargar(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            {cargandoOrden && <div className="text-slate-600 dark:text-slate-400 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Cargando...</div>}
            <div className="space-y-2">
              {opciones.map(o => (
                <button key={o.tipo + o.id} onClick={() => o.tipo === 'Proforma' ? cargarProforma(o.id) : cargarOrden(o.id)} className="w-full text-left px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-700">
                  <div className="text-xs text-slate-600 dark:text-slate-400">{o.tipo}</div>
                  <div className="text-sm">{o.titulo}</div>
                  {o.cliente && <div className="text-xs text-slate-600 dark:text-slate-400">{o.cliente}</div>}
                </button>
              ))}
              {opciones.length === 0 && !cargandoOrden && <div className="text-slate-600 dark:text-slate-400 text-sm">No hay proformas aprobadas ni órdenes terminadas.</div>}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-sky-700 dark:text-sky-400" /> Registrar Cliente
              </h3>
              <button onClick={() => setMostrarRegistroCliente(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              El cliente <span className="text-slate-900 dark:text-white font-mono">{registroCliente.numeroIdentificacion}</span> no existe. Complete los datos para registrarlo.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Tipo de identificación</label>
                <select
                  value={registroCliente.tipoIdentificacion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, tipoIdentificacion: e.target.value })}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                >
                  <option value="05">Cédula (05)</option>
                  <option value="04">RUC (04)</option>
                  <option value="07">Consumidor Final (07)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Cédula / RUC</label>
                <input
                  value={registroCliente.numeroIdentificacion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, numeroIdentificacion: e.target.value })}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono"
                  placeholder="9999999999999"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Nombres y Apellidos / Razón Social</label>
                <input
                  value={registroCliente.nombre}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, nombre: e.target.value })}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="Juan Pérez"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Teléfono</label>
                <input
                  value={registroCliente.telefono}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, telefono: e.target.value })}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="0999999999"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Email</label>
                <div className="relative">
                  <input
                    value={registroCliente.email}
                    onChange={(e) => setRegistroCliente({ ...registroCliente, email: e.target.value })}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm pr-8"
                    placeholder="cliente@correo.com"
                  />
                  <Mail className="w-3 h-3 text-slate-500 absolute right-3 top-3" />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Dirección</label>
                <input
                  value={registroCliente.direccion}
                  onChange={(e) => setRegistroCliente({ ...registroCliente, direccion: e.target.value })}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                  placeholder="Av. Siempre Viva 123"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMostrarRegistroCliente(false)}
                  className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" /> Ingreso Manual de Transferencia
              </h3>
              <button onClick={() => setMostrarModalManualTransferencia(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Banco Origen</label>
                <select
                  value={manualBanco}
                  onChange={(e) => setManualBanco(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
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
                  <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Especifica el banco</label>
                  <input
                    value={manualBancoOtro}
                    onChange={(e) => setManualBancoOtro(e.target.value)}
                    placeholder="Ej. Banco Internacional"
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">N° de Comprobante / Referencia</label>
                <input
                  type="text"
                  placeholder="Ej. 122566589"
                  value={manualComprobante}
                  onChange={(e) => setManualComprobante(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Monto de la Transferencia ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ej. 402.26"
                  value={manualMonto}
                  onChange={(e) => setManualMonto(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono text-right"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMostrarModalManualTransferencia(false)}
                  className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm"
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
