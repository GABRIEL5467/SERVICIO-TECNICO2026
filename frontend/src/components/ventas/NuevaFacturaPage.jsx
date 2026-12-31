import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/ui/Toast';
import api from '../../services/api';
import { clientesAPI, repuestosAPI, facturaAPI, iaAPI } from '../../services/api';

export default function NuevaFacturaPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [clienteQ, setClienteQ] = useState('');
  const [clienteSel, setClienteSel] = useState(null);
  const [showCli, setShowCli] = useState(false);
  const [nuevoClienteOpen, setNuevoClienteOpen] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', numeroIdentificacion: '', direccion: '', telefono: '', email: '' });
  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [items, setItems] = useState([{ desc: '', productoId: null, tipo: 'BIEN', cant: 1, pu: 0, descuento: 0, iva: 15, imei: '', search: '', series: [] }]);
  const [formaPago, setFormaPago] = useState('EFECTIVO');
  const condicionPagoPos = formaPago === 'CREDITO' ? 'CREDITO' : 'CONTADO';
  const [plazoMeses, setPlazoMeses] = useState(3);
  const [entradaInicial, setEntradaInicial] = useState('');
  const [porcentajeInteres, setPorcentajeInteres] = useState(3.76);
  const [observaciones, setObservaciones] = useState('');
  const [emitiendo, setEmitiendo] = useState(false);
  const [fechaEmision, setFechaEmision] = useState(new Date().toISOString().split('T')[0]);
  const [numeroComprobanteTransferencia, setNumeroComprobanteTransferencia] = useState('');
  const [bancoOrigenTransferencia, setBancoOrigenTransferencia] = useState('');
  const [montoTransferencia, setMontoTransferencia] = useState(0);
  const [formaPagoEntrada, setFormaPagoEntrada] = useState('EFECTIVO');
  const [archivoComprobante, setArchivoComprobante] = useState(null);
  const [leyendoComprobante, setLeyendoComprobante] = useState(false);
  const [comprobanteModalOpen, setComprobanteModalOpen] = useState(false);
  const [comprobanteEntradaOpen, setComprobanteEntradaOpen] = useState(false);
  const [comprobanteConfirmado, setComprobanteConfirmado] = useState(false);
  const [montoComprobante, setMontoComprobante] = useState(null);

  useEffect(() => {
    clientesAPI.listar('').then((r) => setClientes(Array.isArray(r.data) ? r.data : (r.data?.content || []))).catch(()=>{});
    repuestosAPI.listar().then((r)=>setProductos(Array.isArray(r.data)?r.data:(r.data?.content||[]))).catch(()=>{});
  }, []);

  const resetForm = () => {
    setFormaPago('EFECTIVO');
    setEntradaInicial('');
    setPorcentajeInteres(3.76);
    setFormaPagoEntrada('EFECTIVO');
    setNumeroComprobanteTransferencia('');
    setBancoOrigenTransferencia('');
    setMontoTransferencia(0);
    setMontoComprobante(null);
    setArchivoComprobante(null);
    setLeyendoComprobante(false);
    setComprobanteModalOpen(false);
    setComprobanteConfirmado(false);
    setComprobanteEntradaOpen(false);
    setPlazoMeses(3);
    setItems([{ desc: '', productoId: null, tipo: 'BIEN', cant: 1, pu: 0, descuento: 0, iva: 15, imei: '', search: '', series: [] }]);
    setObservaciones('');
    setClienteSel(null);
    setClienteQ('');
    setShowCli(false);
    setNuevoClienteOpen(false);
    setNuevoCliente({ nombre: '', numeroIdentificacion: '', direccion: '', telefono: '', email: '' });
    setGuardandoCliente(false);
    setFechaEmision(new Date().toISOString().split('T')[0]);
  };

  useEffect(() => {
    resetForm();
  }, []);

  const filteredClientes = useMemo(() => clientes.filter((c) => {
    const q = clienteQ.toLowerCase();
    return !q || (c.nombre||'').toLowerCase().includes(q) || (c.numeroIdentificacion||'').includes(q) || (c.identificacion||'').includes(q);
  }), [clientes, clienteQ]);

  const esConsumidorFinal = clienteSel ? (clienteSel.numeroIdentificacion === '9999999999999' || !!clienteSel.esConsumidorFinal) : false;
  const inicialesCliente = clienteSel ? (clienteSel.nombre || 'CF').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'CF';
  const updateCliente = (field, value) => setClienteSel((prev) => prev ? { ...prev, [field]: value, ...(field === 'email' ? { correo: value } : {}) } : prev);
  const cargarConsumidorFinal = () => {
    setClienteSel({ id: null, nombre: 'Consumidor Final', numeroIdentificacion: '9999999999999', tipoIdentificacion: '07', telefono: '', email: '', direccion: '', esConsumidorFinal: true });
    setClienteQ('');
    setShowCli(false);
  };
  const guardarNuevoCliente = async () => {
    if (!nuevoCliente.nombre?.trim() || !nuevoCliente.numeroIdentificacion?.trim()) return alert('Ingresa nombre y cédula/RUC');
    setGuardandoCliente(true);
    try {
      const res = await clientesAPI.crear({
        tipoIdentificacion: '07',
        nombre: nuevoCliente.nombre.trim(),
        numeroIdentificacion: nuevoCliente.numeroIdentificacion.trim(),
        direccion: nuevoCliente.direccion.trim(),
        telefono: nuevoCliente.telefono.trim(),
        email: nuevoCliente.email.trim(),
      });
      const c = res.data || {};
      setClienteSel({
        id: c.id || null,
        nombre: c.nombre || nuevoCliente.nombre.trim(),
        numeroIdentificacion: c.numeroIdentificacion || nuevoCliente.numeroIdentificacion.trim(),
        tipoIdentificacion: c.tipoIdentificacion || '07',
        telefono: c.telefono || nuevoCliente.telefono.trim(),
        email: c.email || nuevoCliente.email.trim(),
        direccion: c.direccion || nuevoCliente.direccion.trim(),
        esConsumidorFinal: false,
      });
      setClienteQ('');
      setShowCli(false);
      setNuevoClienteOpen(false);
      setNuevoCliente({ nombre: '', numeroIdentificacion: '', direccion: '', telefono: '', email: '' });
    } catch (e) {
      alert(e.response?.data?.message || 'Error al crear el cliente');
    } finally {
      setGuardandoCliente(false);
    }
  };

  const subtotal = items.reduce((a, i) => a + i.cant * i.pu - i.descuento, 0);
  const iva = items.reduce((a, i) => a + (i.cant * i.pu - i.descuento) * (i.iva / 100), 0);
  const totalContado = subtotal + iva;

  let cuotaMensual = 0;
  let interesTotal = 0;
  let totalConInteres = totalContado;
  if (condicionPagoPos === 'CREDITO') {
    const saldoFinanciar = Math.max(0, totalContado - Number(entradaInicial || 0));
    const i = porcentajeInteres / 100;
    const n = plazoMeses;
    cuotaMensual = n > 0 ? saldoFinanciar * (i / (1 - Math.pow(1 + i, -n))) : 0;
    interesTotal = cuotaMensual * n - saldoFinanciar;
    totalConInteres = totalContado + interesTotal;
  }

  const totalEsperado = condicionPagoPos === 'CREDITO' ? Number(entradaInicial || 0) : totalContado;
  const montoCentavos = Math.round(Number(montoComprobante || 0) * 100);
  const totalCentavos = Math.round(totalEsperado * 100);
  const esMontoValido = !!numeroComprobanteTransferencia && montoCentavos > 0 && Math.abs(montoCentavos - totalCentavos) <= 1 && !leyendoComprobante;

  const leerComprobanteConIA = useCallback(async (archivo) => {
    const file = archivo || archivoComprobante;
    if (!file) return alert('Seleccione una imagen o PDF del comprobante');
    setLeyendoComprobante(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(new Error('Error leyendo archivo'));
        reader.readAsDataURL(file);
      });
      const mimeType = file.type;
      const montoEsperado = condicionPagoPos === 'CREDITO' ? null : totalContado;
      const resp = await iaAPI.leerTransferencia({ imagenBase64: base64, mimeType, montoEsperado });
      const data = resp.data;
      if (data.numeroComprobante) setNumeroComprobanteTransferencia(data.numeroComprobante);
      if (data.bancoOrigen) setBancoOrigenTransferencia(data.bancoOrigen);
      if (data.montoTransferido) {
        const limpio = String(data.montoTransferido).replace(/,/g, '.').replace(/^0+(?=\d)/, '');
        setMontoComprobante(Number(limpio));
        if (condicionPagoPos === 'CREDITO') setEntradaInicial(limpio);
        else setMontoTransferencia(Number(limpio));
      }
      addToast({ title: 'Comprobante leído con IA', description: 'Datos extraídos automáticamente', variant: 'success' });
    } catch (err) {
      alert('Error leyendo comprobante: ' + (err.response?.data?.message || err.message));
    } finally {
      setLeyendoComprobante(false);
    }
  }, [condicionPagoPos, totalContado, archivoComprobante]);

  useEffect(() => {
    const handlePaste = async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const namedFile = new File([file], `comprobante-pegado-${Date.now()}.png`, { type: file.type });
            setArchivoComprobante(namedFile);
            e.preventDefault();
            await leerComprobanteConIA(namedFile);
            return;
          }
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [leerComprobanteConIA]);

  const handleEmitir = async () => {
    if (items.length === 0) return alert('Agregue al menos un ítem');
    setEmitiendo(true);
    try {
      const cliente = clienteSel || { id: null, nombre: 'Consumidor Final', numeroIdentificacion: '9999999999999', tipoIdentificacion: '07', telefono: '', email: '', direccion: '', esConsumidorFinal: true };
      if (condicionPagoPos === 'CREDITO' && cliente.numeroIdentificacion === '9999999999999') return setEmitiendo(false) || alert('No se permite venta a Crédito para Consumidor Final');
      const formaPagoSriMap = { EFECTIVO: '01', TRANSFERENCIA: '20', TARJETA: '19', CREDITO: '20' };
      const payload = {
        tipoIdentificacion: cliente.tipoIdentificacion || '07',
        numeroIdentificacion: cliente.numeroIdentificacion || '9999999999999',
        nombreCliente: cliente.nombre || 'Consumidor Final',
        telefono: cliente.telefono || '',
        email: cliente.email || cliente.correo || '',
        correo: cliente.email || cliente.correo || '',
        direccion: cliente.direccion || '',
        formaPagoSri: formaPagoSriMap[formaPago],
        condicionPago: condicionPagoPos,
        abonoInicial: condicionPagoPos === 'CREDITO' ? Number(entradaInicial || 0) : null,
        plazoMeses: condicionPagoPos === 'CREDITO' ? plazoMeses : null,
        numeroCuotas: condicionPagoPos === 'CREDITO' ? plazoMeses : null,
        porcentajeInteres: condicionPagoPos === 'CREDITO' ? porcentajeInteres : null,
        numeroComprobanteTransferencia: numeroComprobanteTransferencia || null,
        bancoOrigenTransferencia: bancoOrigenTransferencia || null,
        montoTransferencia: formaPago === 'TRANSFERENCIA'
          ? (montoTransferencia > 0 ? montoTransferencia : 0)
          : (formaPago === 'CREDITO' && formaPagoEntrada === 'TRANSFERENCIA'
              ? Number(montoComprobante || entradaInicial || 0)
              : 0),
        items: items.map((it) => ({
          productoId: it.productoId || null,
          codigoProducto: it.productoId ? (productos.find(p=>String(p.id)===it.productoId)?.codigo||'') : 'LIBRE',
          descripcion: it.desc || '',
          cantidad: it.cant,
          precioUnitarioSinIva: it.pu,
          descuentoUsd: it.descuento,
          seriesImeis: it.imei ? [it.imei] : [],
        })),
        ordenServicioId: null,
        proformaId: null,
        usuarioEmisor: '',
        observaciones,
      };
      const res = await facturaAPI.emitir(payload);
      setEmitiendo(false);
      const id = res.data?.id || res.data?.facturaId;
      if (id) {
        const pdfRes = await api.get(`/facturas/${id}/pdf`, { responseType: 'blob' });
        if (pdfRes.data.type !== 'application/pdf') {
          const texto = await pdfRes.data.text();
          alert('Error descargando PDF: ' + texto);
          return;
        }
        const url = window.URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
        window.open(url, '_blank');
      }
      navigate('/facturas');
      resetForm();
    } catch (e) {
      setEmitiendo(false);
      alert(e.response?.data?.message || 'Error al emitir factura');
    }
  };

  const updateItem = (idx, patch) => setItems((prev) => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));

  const cambiarFormaPago = (v) => {
    if (v === 'TRANSFERENCIA') {
      const tieneItems = items.some((it) => (it.cant || 0) * (it.pu || 0) > 0);
      if (!tieneItems) return alert('Agrega primero los productos o repuestos antes de registrar la transferencia');
      setFormaPago(v);
      setFormaPagoEntrada('EFECTIVO');
      setComprobanteModalOpen(true);
      return;
    }
    setFormaPago(v);
    setFormaPagoEntrada('EFECTIVO');
    setNumeroComprobanteTransferencia('');
    setBancoOrigenTransferencia('');
    setMontoTransferencia(0);
    setMontoComprobante(null);
    setArchivoComprobante(null);
    setLeyendoComprobante(false);
    setComprobanteConfirmado(false);
    setComprobanteModalOpen(false);
    setComprobanteEntradaOpen(false);
    if (v !== 'CREDITO') setEntradaInicial('');
  };

  const cerrarComprobante = () => {
    setComprobanteModalOpen(false);
    setComprobanteEntradaOpen(false);
  };

  const confirmarComprobante = () => {
    if (!esMontoValido) return;
    setComprobanteConfirmado(true);
    setComprobanteModalOpen(false);
    setComprobanteEntradaOpen(false);
  };

  const comprobanteBlock = (
    <>
      <div className="flex items-center gap-2 mb-4">
        <span className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 px-2 py-0.5 rounded mr-2">🏦</span>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Datos del Comprobante de Transferencia</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">N° Comprobante / Referencia *</label>
          <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" placeholder="Ej. 142795696" value={numeroComprobanteTransferencia} onChange={(e)=>setNumeroComprobanteTransferencia(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Banco Origen</label>
          <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" placeholder="Ej. Banco Pichincha, Produbanco" value={bancoOrigenTransferencia} onChange={(e)=>setBancoOrigenTransferencia(e.target.value)} />
        </div>
      </div>
      <div className="flex items-center gap-3 w-full mt-4">
        <button type="button" onClick={()=>document.getElementById('comprobanteFileInput').click()} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap">
          📎 Seleccionar comprobante
        </button>
        <button onClick={leerComprobanteConIA} disabled={leyendoComprobante || !archivoComprobante} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-100 dark:hover:bg-blue-800/30 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
          {leyendoComprobante ? 'Analizando con IA…' : '🤖 Leer comprobante con IA'}
        </button>
      </div>
      <input id="comprobanteFileInput" type="file" accept="image/*,application/pdf" className="hidden" onChange={async (e)=>{ const f=e.target.files?.[0]; if(f){setArchivoComprobante(f); await leerComprobanteConIA(f);}} } />
      {archivoComprobante && (
        <div className="flex items-center justify-between gap-2 w-full px-3 py-2 mt-2 rounded-lg bg-slate-800/60 border border-slate-700/80 text-xs text-slate-300">
          <span className="truncate min-w-0 text-slate-400 dark:text-slate-300">{archivoComprobante.name}</span>
          <button type="button" onClick={()=>setArchivoComprobante(null)} className="shrink-0 px-2 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-400 dark:hover:text-rose-300 transition-colors" title="Limpiar archivo">
            ×
          </button>
        </div>
      )}
      {!archivoComprobante && (
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-4 text-center text-sm text-slate-500 dark:text-slate-400 mt-3">
          O pega una imagen del comprobante aquí con <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono">Ctrl+V</kbd>
        </div>
      )}
      <div className="text-xs text-slate-500 dark:text-slate-400 mt-3">
        El monto transferido se registra como {condicionPagoPos === 'CREDITO' ? 'abono inicial' : 'pago total'} en Tesorería.
      </div>
      {montoComprobante != null && esMontoValido ? (
        <div className="flex items-center gap-2 px-3 py-2 mt-3 rounded-lg text-sm font-medium border bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
          ✅
          <span>✅ Monto verificado ($${(montoCentavos / 100).toFixed(2)}) coincide con el {condicionPagoPos === 'CREDITO' ? 'monto de la entrada' : 'total a facturar'}</span>
        </div>
      ) : montoComprobante != null && !esMontoValido ? (
        <div className="flex items-center gap-2 px-3 py-2 mt-3 rounded-lg text-sm font-medium border bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400">
          ⚠️
          <span>El valor del comprobante ($${montoComprobante.toFixed(2)}) no coincide con el {condicionPagoPos === 'CREDITO' ? 'monto esperado' : 'total a facturar'} ($${totalEsperado.toFixed(2)})</span>
        </div>
      ) : null}
      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
        <button type="button" onClick={cerrarComprobante} className="px-4 py-2 rounded-lg text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancelar</button>
        <button type="button" onClick={confirmarComprobante} disabled={!esMontoValido} className={`px-4 py-2 rounded-lg font-medium transition-colors ${
          esMontoValido ? 'bg-emerald-700 hover:bg-emerald-600 text-white' : 'bg-slate-700 text-slate-400 opacity-50 cursor-not-allowed'
        }`}>Confirmar / Guardar datos</button>
      </div>
    </>
  );

  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-900 dark:text-white">Nueva factura de venta</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Complete los datos del cliente y los ítems. El IVA (15 %, 5 % o 0 %) y los totales se calculan automáticamente.</p>
        </div>
        <button onClick={() => navigate('/facturas')} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap">← Volver</button>
      </div>

        <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">①</span>Datos del comprobante</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-2 py-1">
                <svg className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">Fecha *</label>
                <input type="date" className="bg-transparent border-0 p-0 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none" value={fechaEmision} onChange={(e)=>setFechaEmision(e.target.value)} />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                SRI 01 · Factura Electrónica
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Cliente *</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg pl-9 px-3 py-2" value={clienteSel ? clienteSel.nombre : clienteQ} onChange={(e)=>{setClienteSel(null); setClienteQ(e.target.value); setShowCli(true);}} onFocus={()=>setShowCli(true)} onBlur={()=>setTimeout(()=>setShowCli(false),150)} placeholder="Buscar por nombre o cédula/RUC..." />
                {showCli && filteredClientes.length>0 && (
                  <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow">
                    {filteredClientes.map((c)=>(
                      <div key={c.id} onClick={()=>{setClienteSel(c); setShowCli(false);}} className="px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-sm">
                        {c.nombre} — {c.identificacion || c.numeroIdentificacion}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={cargarConsumidorFinal} className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors">
                  CF Rápido
                </button>
                <button type="button" onClick={()=>setNuevoClienteOpen(true)} className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                  + Nuevo
                </button>
              </div>
            </div>
          </div>

          {clienteSel && (
            <div className="mt-3 p-4 rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-emerald-600/20 text-emerald-400 font-bold w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                    {inicialesCliente}
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${esConsumidorFinal ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                    {esConsumidorFinal ? '• Consumidor Final' : '• Cliente Verificado'}
                  </span>
                </div>
                <button type="button" onClick={()=>{setClienteSel(null); setClienteQ(''); setShowCli(true);}} className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors whitespace-nowrap">
                  Cambiar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">CÉDULA / RUC</div>
                  <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">{clienteSel.identificacion || clienteSel.numeroIdentificacion || '—'}</div>
                </div>
                <label className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 px-3 py-2 block">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">DIRECCIÓN</span>
                  <input className="mt-1 w-full bg-transparent border-0 p-0 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none" value={clienteSel.direccion || ''} onChange={(e)=>updateCliente('direccion', e.target.value)} placeholder="Agregar dirección..." />
                </label>
                <label className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 px-3 py-2 block">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">TELÉFONO</span>
                  <input className="mt-1 w-full bg-transparent border-0 p-0 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none" value={clienteSel.telefono || ''} onChange={(e)=>updateCliente('telefono', e.target.value)} placeholder="0999999999" />
                </label>
                <label className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 px-3 py-2 block">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">CORREO ELECTRÓNICO</span>
                  <input className="mt-1 w-full bg-transparent border-0 p-0 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none" value={clienteSel.email || clienteSel.correo || ''} onChange={(e)=>updateCliente('email', e.target.value)} placeholder="correo@ejemplo.com" />
                </label>
              </div>
            </div>
          )}
          {!clienteSel && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Seleccione un cliente para ver su perfil y datos de contacto.</p>
          )}
        </div>

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">②</span>Detalle de bienes y servicios</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-slate-500 dark:text-slate-400 text-xs">
            <th className="text-left py-2">PRODUCTO / DESCRIPCIÓN</th><th>TIPO</th><th>CANT.</th><th>P. UNITARIO</th><th>DESCUENTO</th><th>IVA</th><th>TOTAL</th><th></th>
          </tr></thead>
          <tbody>
            {items.map((it, idx) => {
              const filtered = productos.filter((p) => {
                const q = (it.search||'').toLowerCase();
                if (!q) return true;
                return (p.codigo||'').toLowerCase().includes(q) || (p.nombre||'').toLowerCase().includes(q) || (p.descripcion||'').toLowerCase().includes(q);
              });
              return (
                <tr key={idx} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2 text-slate-800 dark:text-slate-100">
                    <select className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" value={it.productoId ? it.productoId : 'libre'} onChange={async (e)=>{ const v=e.target.value; if(v==='libre'){ updateItem(idx,{productoId:null, desc:'Ítem libre', search:'', tipo:'SERVICIO', series:[]}); } else { const p=productos.find(x=>String(x.id)===v); if(p){ updateItem(idx,{productoId:p.id, desc:p.nombre||p.descripcion, search:'', pu:p.precioVentaSinIva||p.precioVenta||0, iva:p.tarifaIva||15, tipo:'BIEN', series:[]}); try { const r = await (await fetch(`http://localhost:8888/api/inventario/productos/${p.id}/series-disponibles`, { headers:{Authorization:`Bearer ${localStorage.getItem('token')}`} })).json(); updateItem(idx,{series: Array.isArray(r)?r:[]}); } catch(e){} } } }}>
                      <option value="libre">Ítem libre (sin producto)</option>
                      {productos.map((p)=>(<option key={p.id} value={p.id}>{p.codigo} — {p.nombre||p.descripcion}</option>))}
                    </select>
                    {!it.productoId && (
                      <input className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" placeholder="Escribe la descripción del bien o servicio..." value={it.desc==='Ítem libre'?'':it.desc} onChange={(e)=>updateItem(idx,{desc:e.target.value||'Ítem libre'})} />
                    )}
                    {it.series && it.series.length>0 && (
                      <select className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" value={it.imei||''} onChange={(e)=>updateItem(idx,{imei:e.target.value})}>
                        <option value="">Seleccione IMEI/Serie</option>
                        {it.series.map((s)=>(<option key={s.id||s.numeroSerie} value={s.numeroSerie||s.imei}>{s.numeroSerie||s.imei}</option>))}
                      </select>
                    )}
                  </td>
                  <td><select className="bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-slate-800 dark:text-slate-100" value={it.tipo} onChange={(e)=>updateItem(idx,{tipo:e.target.value})}><option>BIEN</option><option>SERVICIO</option></select></td>
                  <td><input type="number" className="w-16 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-slate-800 dark:text-slate-100" value={it.cant} onChange={(e)=>updateItem(idx,{cant:+e.target.value})} /></td>
                  <td><input type="number" className="w-20 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-slate-800 dark:text-slate-100" value={it.pu} onChange={(e)=>updateItem(idx,{pu:+e.target.value})} /></td>
                  <td><input type="number" className="w-20 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-slate-800 dark:text-slate-100" value={it.descuento} onChange={(e)=>updateItem(idx,{descuento:+e.target.value})} /></td>
                  <td><select className="bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-slate-800 dark:text-slate-100" value={it.iva} onChange={(e)=>updateItem(idx,{iva:+e.target.value})}><option value={15}>15</option><option value={5}>5</option><option value={0}>0</option></select></td>
                  <td className="text-right">{((it.cant*it.pu-it.descuento)*(1+it.iva/100)).toFixed(2)}</td>
                  <td><button onClick={()=>setItems(items.filter((_,i)=>i!==idx))} className="text-red-500">×</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button onClick={()=>setItems([...items,{desc:'',productoId:null,tipo:'BIEN',cant:1,pu:0,descuento:0,iva:15,imei:'',search:''}])} className="text-sm text-emerald-600 dark:text-emerald-400">+ Agregar ítem</button>
      </div>

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">③</span>Información adicional</h2>
        <textarea className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" placeholder="Observaciones..." rows={3} value={observaciones} onChange={(e)=>setObservaciones(e.target.value)}></textarea>
        <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-xl p-4 flex justify-between items-center">
          <span className="font-bold">Total a pagar</span>
          <span className="text-2xl font-bold">${totalConInteres.toFixed(2)}</span>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
          <div>Subtotal (base imponible): ${subtotal.toFixed(2)}</div>
          <div>IVA: ${iva.toFixed(2)}</div>
      {condicionPagoPos === 'CREDITO' && (
            <>
              <div>Saldo a financiar: ${Math.max(0, totalContado - Number(entradaInicial || 0)).toFixed(2)}</div>
              <div>Interés total (${porcentajeInteres}% mensual): ${interesTotal.toFixed(2)}</div>
              <div>Cuota mensual: ${cuotaMensual.toFixed(2)} × ${plazoMeses} meses</div>
            </>
          )}
        </div>
        <div>
          <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Modalidad / Forma de pago *</label>
          <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={formaPago} onChange={(e)=>cambiarFormaPago(e.target.value)}>
            <option value="EFECTIVO">Efectivo</option>
            <option value="TRANSFERENCIA">Transferencia / Depósito</option>
            <option value="TARJETA">Tarjeta de Crédito / Débito</option>
            <option value="CREDITO">Crédito Directo (Cuotas)</option>
          </select>
          {formaPago === 'TRANSFERENCIA' && comprobanteConfirmado && numeroComprobanteTransferencia && (
            <button type="button" onClick={()=>setComprobanteModalOpen(true)} className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-100 dark:hover:bg-blue-800/30 transition-colors whitespace-nowrap">
              🏦 Comprobante #{numeroComprobanteTransferencia} - Editar
            </button>
          )}
        </div>
        {condicionPagoPos === 'CREDITO' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 w-full">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white">Financiamiento (Crédito Directo)</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400">Plazo (meses)</label>
                  <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={plazoMeses} onChange={(e)=>setPlazoMeses(parseInt(e.target.value)||3)}>
                    <option value={3}>3 meses</option><option value={6}>6 meses</option><option value={9}>9 meses</option><option value={12}>12 meses</option><option value={18}>18 meses</option><option value={24}>24 meses</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400">Entrada / Abono Inicial ($)</label>
                  <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" type="number" value={entradaInicial} onChange={(e)=>{const limpio=e.target.value.replace(/^0+(?=\d)/,'');setEntradaInicial(limpio);}} placeholder="0.00" />
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400">Interés Mensual (%)</label>
                  <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" type="number" value={porcentajeInteres} onChange={(e)=>setPorcentajeInteres(parseFloat(e.target.value)||3.76)} step="0.01" />
                </div>
              </div>
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div>Cuota mensual: ${cuotaMensual.toFixed(2)} × ${plazoMeses} meses</div>
                <div>Saldo a financiar: ${Math.max(0, totalContado - Number(entradaInicial || 0)).toFixed(2)}</div>
                <div>Interés total: ${interesTotal.toFixed(2)}</div>
                <div>Total crédito: ${totalConInteres.toFixed(2)}</div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Forma de pago de la Entrada</label>
                  <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={formaPagoEntrada} onChange={(e)=>{
                    const v = e.target.value;
                    setFormaPagoEntrada(v);
                    if (v === 'TRANSFERENCIA') {
                      if (!items.some((it) => (it.cant || 0) * (it.pu || 0) > 0)) {
                        alert('Agrega primero los productos o repuestos antes de registrar la transferencia');
                        setFormaPagoEntrada('EFECTIVO');
                        return;
                      }
                      setComprobanteEntradaOpen(true);
                    }
                  }}>
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TRANSFERENCIA">Transferencia / Depósito</option>
                  </select>
                </div>
                {formaPagoEntrada === 'TRANSFERENCIA' && comprobanteEntradaOpen && (
                  <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-4">
                    {comprobanteBlock}
                  </div>
                )}
                {formaPagoEntrada === 'TRANSFERENCIA' && !comprobanteEntradaOpen && numeroComprobanteTransferencia && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-xs text-blue-700 dark:text-blue-300">Comprobante</div>
                      <div className="text-sm font-semibold text-blue-800 dark:text-blue-200 truncate">#{numeroComprobanteTransferencia} · {bancoOrigenTransferencia || 'Banco por definir'}</div>
                    </div>
                    <button type="button" onClick={()=>setComprobanteEntradaOpen(true)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap">
                      Editar comprobante
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
          <button onClick={handleEmitir} disabled={emitiendo} className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-950/30 inline-flex items-center gap-2 transition-all whitespace-nowrap">{emitiendo ? 'Emitiendo...' : '✓ Emitir factura'}</button>
          <button onClick={()=>navigate('/facturas')} className="px-5 py-3 rounded-xl text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap">Cancelar</button>
        </div>
      </div>
      {comprobanteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl w-full max-w-lg p-6">
            {comprobanteBlock}
          </div>
        </div>
      )}
      {nuevoClienteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">👤</span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Nuevo cliente rápido</h2>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Nombre *</label>
                <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={nuevoCliente.nombre} onChange={(e)=>setNuevoCliente((p)=>({...p, nombre:e.target.value}))} placeholder="Nombre o razón social" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Cédula / RUC *</label>
                <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2 font-mono" value={nuevoCliente.numeroIdentificacion} onChange={(e)=>setNuevoCliente((p)=>({...p, numeroIdentificacion:e.target.value}))} placeholder="123456789" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Dirección</label>
                <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={nuevoCliente.direccion} onChange={(e)=>setNuevoCliente((p)=>({...p, direccion:e.target.value}))} placeholder="Dirección" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Teléfono</label>
                  <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={nuevoCliente.telefono} onChange={(e)=>setNuevoCliente((p)=>({...p, telefono:e.target.value}))} placeholder="0999999999" />
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Correo</label>
                  <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={nuevoCliente.email} onChange={(e)=>setNuevoCliente((p)=>({...p, email:e.target.value}))} placeholder="correo@dominio.com" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
              <button type="button" onClick={()=>setNuevoClienteOpen(false)} className="px-4 py-2 rounded-lg text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancelar</button>
              <button type="button" onClick={guardarNuevoCliente} disabled={guardandoCliente} className={`px-4 py-2 rounded-lg font-medium transition-colors ${guardandoCliente ? 'bg-slate-700 text-slate-400 opacity-50 cursor-not-allowed' : 'bg-emerald-700 hover:bg-emerald-600 text-white'}`}>{guardandoCliente ? 'Guardando...' : 'Guardar y usar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
