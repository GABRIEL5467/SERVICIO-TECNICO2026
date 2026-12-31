import React, { useState, useCallback, useEffect } from 'react';
import axios from 'axios';
import { iaAPI, inventarioAPI } from '../../services/api';
import { Button } from '../ui';
import { Upload, Loader2, Plus, Minimize2, DollarSign, Percent, RefreshCw, Phone, Trash2, Save, FileText, Barcode, ShieldAlert, Gift, Truck, CheckCircle2, AlertCircle } from 'lucide-react';
import { recalcularDesdeCostoOMargen, recalcularDesdePrecioSinIva, recalcularDesdePrecioConIva, formatear2, formatear4, parseNumero } from '../../utils/finanzasErp';

const MARGEN_EQUIPO_DEFAULT = 20;
const MARGEN_REPUESTO_DEFAULT = 25;
const MARGEN_DEFAULT = MARGEN_REPUESTO_DEFAULT;

export default function EscanerFacturaProveedor() {
  const [margenEquipo, setMargenEquipo] = useState(MARGEN_EQUIPO_DEFAULT);
  const [margenRepuesto, setMargenRepuesto] = useState(MARGEN_REPUESTO_DEFAULT);

  const margenInicialParaItem = (it) => {
    const categoria = String(it?.categoriaMargen || '').trim().toUpperCase();
    const tipoLinea = String(it?.tipoLinea || '').trim().toUpperCase();
    if (categoria === 'EQUIPO' || tipoLinea === 'PRODUCTO_SERIALIZADO') {
      return Number(margenEquipo) > 0 ? Number(margenEquipo) : MARGEN_EQUIPO_DEFAULT;
    }
    if (categoria === 'REPUESTO_ACCESORIO') {
      return Number(margenRepuesto) > 0 ? Number(margenRepuesto) : MARGEN_REPUESTO_DEFAULT;
    }
    const reportado = Number(it?.margenRealPorcentaje);
    return Number.isFinite(reportado) && reportado > 0 ? reportado : MARGEN_REPUESTO_DEFAULT;
  };

  const fusionarLineas = (items) => {
    const grupos = new Map();
    const orden = [];
    items.forEach((it) => {
      const clave = `${String(it.descripcion || '').trim().toLowerCase()}\u0000${String(it.codigoProveedor || '').trim()}`;
      if (!grupos.has(clave)) {
        grupos.set(clave, []);
        orden.push(clave);
      }
      grupos.get(clave).push(it);
    });

    return orden.map((clave) => {
      const grupo = grupos.get(clave);
      if (grupo.length === 1) return grupo[0];

      const base = grupo[0];
      const cantidad = grupo.reduce((sum, it) => sum + (parseNumero(it.cantidad) || 0), 0);
      const subtotal = grupo.reduce((sum, it) => sum + (parseNumero(it.subtotalLineaNeto) || 0), 0);
      const descuento = grupo.reduce((sum, it) => sum + (parseNumero(it.descuentoLineaUsd) || 0), 0);
      const series = grupo.flatMap((it) => (it.series || []).map((s) => String(s ?? '').trim()).filter(Boolean));
      const margen = parseNumero(base.margen) > 0 ? parseNumero(base.margen) : margenInicialParaItem(base);
      const costoNeto = cantidad > 0 ? subtotal / cantidad : 0;
      const precioLista = cantidad > 0 ? (subtotal + descuento) / cantidad : 0;
      const esBonificacion = subtotal <= 0.01;
      const c = recalcularDesdeCostoOMargen(costoNeto, margen);

      return {
        ...base,
        cantidad,
        precioUnitarioLista: formatear2(precioLista),
        descuentoLineaUsd: formatear2(descuento),
        subtotalLineaNeto: formatear2(subtotal),
        costoUnitarioNeto: formatear4(costoNeto),
        costoNetoDisplay: formatear2(costoNeto),
        esBonificacion,
        series,
        seriesDetectadas: series,
        margen: formatear2(margen),
        precioVentaSugerido: esBonificacion ? formatear2(0) : formatear2(c.precioSinIva),
        precioConIva: esBonificacion ? formatear2(0) : formatear2(c.precioConIva),
        utilidadUsd: esBonificacion ? formatear2(0) : formatear2(c.utilidadUsd),
        recargoCostoPct: esBonificacion ? formatear2(0) : formatear2(c.recargoCostoPct),
        seriesCompletas: cantidad > 0 && series.length >= cantidad,
      };
    });
  };

  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [factura, setFactura] = useState(null);
  const [items, setItems] = useState([]);
  const [nextCode, setNextCode] = useState('');
  const [seriesModal, setSeriesModal] = useState({ open: false, itemIdx: -1, series: [], titulo: '' });
  const [facturasModal, setFacturasModal] = useState({ open: false, items: [], loading: false });
  const [dragOver, setDragOver] = useState(false);
  const [empresaConfig, setEmpresaConfig] = useState(null);
  const [aplicarRetencion, setAplicarRetencion] = useState(false);
  const [proveedorEspecial, setProveedorEspecial] = useState(false);
  const [condicionPago, setCondicionPago] = useState('CREDITO');
  const [medioPago, setMedioPago] = useState('TRANSFERENCIA');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [bancoOrigen, setBancoOrigen] = useState('');

  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setDragOver(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFile({ target: { files: [file] } });
    }
  };

  useEffect(() => {
    inventarioAPI.siguienteCodigo().then(res => setNextCode(res.data?.siguienteCodigo || '')).catch(() => {});
  }, []);

  useEffect(() => {
    axios.get('http://localhost:8888/api/configuracion/empresa')
      .then(res => setEmpresaConfig(res.data || null)).catch(() => setEmpresaConfig(null));
  }, []);

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const compressImage = (file) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 1600;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, img.height * scale);
      resolve(canvas.toDataURL(file.type).split(',')[1]);
    };
    img.src = URL.createObjectURL(file);
  });

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      let base64;
      if (file.type === 'application/pdf') base64 = await toBase64(file);
      else base64 = await compressImage(file);
       const res = await iaAPI.escanearFactura({ archivoBase64: base64, mimeType: file.type, margenGananciaPorcentaje: Number(margenRepuesto) });
       const data = res.data || {};
       const limpiarNumeroIa = (valor) => String(valor ?? '').replace(/\$/g, '').replace(/,/g, '.').trim();
       const numeroIa = (valor) => {
         const limpio = limpiarNumeroIa(valor);
         const numero = Number(limpio);
         return Number.isFinite(numero) ? numero : 0;
       };
        setFactura({
          proveedor: data.proveedor || '',
          rucProveedor: data.rucProveedor || '',
          numeroFactura: data.numeroFactura || '',
          numeroAutorizacion: data.numeroAutorizacion || '',
          fechaEmision: data.fechaEmision || '',
          subtotalSinIva: numeroIa(data.subtotalSinIva ?? data.subtotal),
          totalDescuento: numeroIa(data.totalDescuento ?? data.descuento),
          totalIva15: numeroIa(data.totalIva15 ?? data.iva ?? data.totalIva),
          totalFactura: numeroIa(data.totalFactura ?? data.total ?? data.importeTotal),
        });
        const rawItems = Array.isArray(data.items) ? data.items : [];
         setItems(fusionarLineas(rawItems.map((it, i) => {
          const costoNeto = numeroIa(it?.costoUnitarioNeto ?? it?.costoNeto ?? it?.costo) || 0;
         const m = margenInicialParaItem(it);
         const c = recalcularDesdeCostoOMargen(costoNeto, m);
          const esFlete = it?.tipoLinea === 'SERVICIO_FLETE';
           const esBono = it?.esBonificacion === true;
           const series = Array.isArray(it?.seriesDetectadas) ? [...it.seriesDetectadas] : [];
           return {
            ...it,
            _id: i,
            codigoProveedor: String(it?.codigoProveedor || ''),
            descripcion: String(it?.descripcion || ''),
             cantidad: numeroIa(it?.cantidad ?? it?.cant) || 0,
             precioUnitarioLista: numeroIa(it?.precioUnitarioLista ?? it?.costoLista ?? it?.precioUnitario ?? it?.costoUnitario ?? it?.valorUnitario ?? it?.precio),
             descuentoLineaUsd: numeroIa(it?.descuentoLineaUsd ?? it?.descuento),
             subtotalLineaNeto: numeroIa(it?.subtotalLineaNeto ?? it?.subtotal),
           costoUnitarioNeto: costoNeto,
           tipoLinea: it?.tipoLinea || 'PRODUCTO_NORMAL',
           categoriaMargen: it?.categoriaMargen || 'REPUESTO_ACCESORIO',
           esBonificacion: esBono,
           series,
           seriesDetectadas: series,
           margen: formatear2(m),
           precioVentaSugerido: formatear2(c.precioSinIva),
           precioConIva: formatear2(c.precioConIva),
           utilidadUsd: formatear2(c.utilidadUsd),
           recargoCostoPct: formatear2(c.recargoCostoPct),
           costoNetoDisplay: formatear2(costoNeto),
           esFlete,
           esBono,
           seriesCompletas: series.length > 0 && series.length >= (Number(it?.cantidad) || 0),
           repuestoIdExistente: it?.repuestoIdExistente ?? null,
         };
       })));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setScanning(false);
    }
  };

  const updateItem = useCallback((idx, field, value) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== idx) return it;
      const next = { ...it, [field]: value };
      if (field === 'precioUnitarioLista' || field === 'descuentoLineaUsd' || field === 'cantidad') {
        const precioLista = parseNumero(next.precioUnitarioLista || 0);
        const descuento = parseNumero(next.descuentoLineaUsd || 0);
        const cant = parseNumero(next.cantidad || 0);
        const subtotalNeto = (precioLista * cant) - descuento;
        next.subtotalLineaNeto = formatear2(subtotalNeto);
        const costoNeto = cant > 0 ? subtotalNeto / cant : 0;
        next.costoUnitarioNeto = formatear4(costoNeto);
        next.costoNetoDisplay = formatear2(costoNeto);
        next.esBonificacion = subtotalNeto <= 0.01;
        if (next.esBonificacion) {
          next.costoUnitarioNeto = formatear4(0.01);
          next.costoNetoDisplay = formatear2(0.01);
          next.precioVentaSugerido = formatear2(0);
          next.precioConIva = formatear2(0);
          next.utilidadUsd = formatear2(0);
          next.recargoCostoPct = formatear2(0);
          next.margen = formatear2(MARGEN_DEFAULT);
        } else {
          const m = parseNumero(next.margen || MARGEN_DEFAULT);
          const c = recalcularDesdeCostoOMargen(costoNeto, m);
          next.precioVentaSugerido = formatear2(c.precioSinIva);
          next.precioConIva = formatear2(c.precioConIva);
          next.utilidadUsd = formatear2(c.utilidadUsd);
          next.recargoCostoPct = formatear2(c.recargoCostoPct);
        }
      } else if (field === 'margen') {
        const m = parseNumero(value) || MARGEN_DEFAULT;
        next.margen = formatear2(m);
        const costo = parseNumero(next.costoUnitarioNeto || 0);
        const c = recalcularDesdeCostoOMargen(costo, m);
        next.precioVentaSugerido = formatear2(c.precioSinIva);
        next.precioConIva = formatear2(c.precioConIva);
        next.utilidadUsd = formatear2(c.utilidadUsd);
        next.recargoCostoPct = formatear2(c.recargoCostoPct);
      } else if (field === 'precioVentaSugerido') {
        const costo = parseNumero(next.costoUnitarioNeto || 0);
        const p = parseNumero(value);
        const c = recalcularDesdePrecioSinIva(costo, p);
        next.margen = formatear2(c.margenRealPct);
        next.precioConIva = formatear2(c.precioConIva);
        next.utilidadUsd = formatear2(c.utilidadUsd);
        next.recargoCostoPct = formatear2(c.recargoCostoPct);
      } else if (field === 'precioConIva') {
        const costo = parseNumero(next.costoUnitarioNeto || 0);
        const c = recalcularDesdePrecioConIva(costo, parseNumero(value));
        next.precioVentaSugerido = formatear2(c.precioSinIva);
        next.margen = formatear2(c.margenRealPct);
        next.utilidadUsd = formatear2(c.utilidadUsd);
        next.recargoCostoPct = formatear2(c.recargoCostoPct);
      }
      return next;
    }));
  }, []);

  const updateSerie = (itemIdx, serieIdx, value) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== itemIdx) return it;
      const next = { ...it };
      const series = [...(next.series || [])];
      series[serieIdx] = value;
      next.series = series;
      return next;
    }));
  };

  const agregarSerie = (itemIdx) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== itemIdx) return it;
      const next = { ...it };
      next.series = [...(next.series || []), ''];
      return next;
    }));
  };

  const quitarSerie = (itemIdx, serieIdx) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== itemIdx) return it;
      const next = { ...it };
      const series = [...(next.series || [])];
      series.splice(serieIdx, 1);
      next.series = series;
      return next;
    }));
  };

  const openSeriesModal = (itemIdx) => {
    const it = items[itemIdx];
    setSeriesModal({
      open: true,
      itemIdx,
      series: [...(it.series || [])],
      titulo: `${it.descripcion || 'Producto'} — Series / IMEI`,
    });
  };

  const closeSeriesModal = () => setSeriesModal({ open: false, itemIdx: -1, series: [], titulo: '' });

  const guardarSeries = () => {
    const { itemIdx, series } = seriesModal;
    setItems((prev) => prev.map((it, i) => {
      if (i !== itemIdx) return it;
      const next = { ...it };
      next.series = series.filter(s => s && s.trim());
      return next;
    }));
    closeSeriesModal();
  };

  const agruparLineasIguales = () => {
    setItems((prev) => fusionarLineas(prev));
  };

  const agregarLinea = () => {
    const m = Number(margenRepuesto) > 0 ? Number(margenRepuesto) : MARGEN_REPUESTO_DEFAULT;
    const c = recalcularDesdeCostoOMargen(0, m);
    const nuevo = {
      codigoProveedor: '', descripcion: '', cantidad: 1, precioUnitarioLista: '0', descuentoLineaUsd: '0',
      subtotalLineaNeto: '0', costoUnitarioNeto: '0', costoNetoDisplay: '0', tipoLinea: 'PRODUCTO_NORMAL', categoriaMargen: 'REPUESTO_ACCESORIO',
      esBonificacion: false, seriesDetectadas: [], series: [], precioVentaSugerido: formatear2(c.precioSinIva),
      precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd),
      recargoCostoPct: formatear2(c.recargoCostoPct), margen: formatear2(m), existeEnInventario: false,
      repuestoIdExistente: null, esFlete: false, esBono: false, seriesCompletas: false,
    };
    setItems(prev => [...prev, nuevo]);
  };

  const eliminarLinea = (idx) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const calcularTotales = () => {
    let subtotal = 0;
    items.forEach(it => {
      if (it.tipoLinea === 'SERVICIO_FLETE') return;
      subtotal += parseNumero(it.subtotalLineaNeto || 0);
    });
    const iva = subtotal * 0.15;
    const total = subtotal + iva;
    return { subtotal, iva, total };
  };

  const confirmar = async () => {
    for (const it of items) {
      if (it.tipoLinea === 'SERVICIO_FLETE') continue;
      if (it.tipoLinea === 'PRODUCTO_SERIALIZADO') {
        const seriesCount = (it.series || []).filter(s => s && s.trim()).length;
        const cantidad = parseNumero(it.cantidad || 0);
        if (seriesCount !== cantidad) {
          alert(`El producto "${it.descripcion}" requiere ${cantidad} series/IMEIs pero tiene ${seriesCount}. Complete las series antes de confirmar.`);
          return;
        }
      }
    }
    if (condicionPago === 'CONTADO' && medioPago === 'TRANSFERENCIA' && !referenciaPago.trim()) {
      alert('El número de comprobante / referencia es obligatorio para pago por transferencia.');
      return;
    }
    setSaving(true);
    try {
      const itemsConfirmados = items.map(it => ({
        ...it,
        seriesDetectadas: it.series || [],
        numeroSerieImei: (it.series || []).filter(s => s && s.trim()).join(', '),
        margenRealPorcentaje: Number(it.margen) || 20,
        precioVentaSinIva: Number(it.precioVentaSugerido) || 0,
        precioVentaConIva: Number(it.precioConIva) || 0,
      }));
      const res = await inventarioAPI.ingresarFactura({
        proveedor: factura.proveedor,
        rucProveedor: factura.rucProveedor,
        numeroFactura: factura.numeroFactura,
        numeroAutorizacion: factura.numeroAutorizacion,
        fechaEmision: factura.fechaEmision,
        totalFactura: factura.totalFactura,
        items: itemsConfirmados,
        aplicarRetencion,
        proveedorContribuyenteEspecial: proveedorEspecial,
        condicionPago,
        medioPago,
        referenciaPago,
        bancoOrigen,
      });
      const data = res.data;
      alert(data?.mensaje || 'Ingreso realizado exitosamente');
      setFactura(null);
      setItems([]);
    } catch (err) {
      alert(err.response?.data?.message || JSON.stringify(err.response?.data) || err.message);
    } finally {
      setSaving(false);
    }
  };

  const abrirFacturasModal = async () => {
    setFacturasModal({ open: true, items: [], loading: true });
    try {
      const res = await inventarioAPI.listarFacturasCompra();
      setFacturasModal({ open: true, items: res.data || [], loading: false });
    } catch (err) {
      alert(err.response?.data?.message || err.message);
      setFacturasModal({ open: false, items: [], loading: false });
    }
  };

  const anularFactura = async (id) => {
    if (!window.confirm('¿Anular esta factura? Se revertirá el stock y se eliminarán los IMEIs asociados.')) return;
    try {
      await inventarioAPI.anularFacturaCompra(id);
      alert('Factura anulada correctamente');
      abrirFacturasModal();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const { subtotal, iva, total } = calcularTotales();
  const totalFacturaInvoice = parseNumero(factura?.totalFactura || 0);
  const diferencia = Math.abs(total - totalFacturaInvoice);
  const cuadreOk = diferencia < 0.01;
  const bloquearConfirmar = diferencia >= 5.00;
  const cuadreWarning = !cuadreOk && diferencia >= 0.02 && diferencia < 5.00;

  const subtotalBienes = items.filter(it => it.tipoLinea !== 'SERVICIO_FLETE').reduce((s, it) => s + parseNumero(it.subtotalLineaNeto || 0), 0);
  const subtotalFlete = items.filter(it => it.tipoLinea === 'SERVICIO_FLETE').reduce((s, it) => s + parseNumero(it.subtotalLineaNeto || 0), 0);
  const ivaTotal = totalFacturaInvoice - subtotalBienes - subtotalFlete;
  const rentaBienes = Math.round(subtotalBienes * 0.02 * 100) / 100;
  const rentaFlete = Math.round(subtotalFlete * 0.01 * 100) / 100;
  const retIva = (aplicarRetencion && proveedorEspecial) ? 0 : Math.round(ivaTotal * 0.30 * 100) / 100;
  const retRenta = Math.round((rentaBienes + rentaFlete) * 100) / 100;
  const totalRetenido = Math.round((retRenta + retIva) * 100) / 100;
  const netoPagar = Math.round((totalFacturaInvoice - totalRetenido) * 100) / 100;

  const getTipoBadge = (it) => {
    if (it.esFlete) return <><Truck className="w-3 h-3 mr-1" /> <span className="text-sky-700 dark:text-sky-400 text-xs font-mono">FLETE/GASTO</span></>;
    if (it.esBono) return <><Gift className="w-3 h-3 mr-1" /> <span className="text-purple-400 text-xs font-mono">🎁 BONIFICADO</span></>;
    if (it.tipoLinea === 'PRODUCTO_SERIALIZADO') return <><Phone className="w-3 h-3 mr-1" /> <span className="text-emerald-700 dark:text-emerald-400 text-xs font-mono">SERIALIZADO</span></>;
    return <span className="text-slate-600 dark:text-slate-400 text-xs">NORMAL</span>;
  };

  const getSeriesButton = (it) => {
    const totalSeries = it.series ? it.series.filter(s => s && s.trim()).length : 0;
    const cantidad = parseNumero(it.cantidad || 0);
    const completa = totalSeries > 0 && totalSeries >= cantidad;
    if (it.esFlete || it.esBono) return <span className="text-slate-500 text-xs">—</span>;
    return (
      <button
        type="button"
        onClick={() => openSeriesModal(items.indexOf(it))}
        className={`flex items-center gap-1 px-2 py-1 rounded text-xs border ${
          completa
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
        }`}
        title="Ver/editar IMEIs / Series"
      >
        <Phone className="w-3 h-3 mr-1" />
        <span>IMEIs ({totalSeries}/{cantidad})</span>
      </button>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white min-h-screen pt-3 px-5 pb-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">INTELIGENCIA ARTIFICIAL Y SRI</span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Ingreso de Compras con IA</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Digitalice facturas de proveedores (PDF, XML del SRI o foto) con extracción automática de costos, IMEIs y asiento contable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Margen Equipos %</span>
              <input type="number" value={margenEquipo} onChange={(e) => setMargenEquipo(e.target.value)} className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100" />
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Margen Repuestos/Acc. %</span>
              <input type="number" value={margenRepuesto} onChange={(e) => setMargenRepuesto(e.target.value)} className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100" />
            </label>
            <button type="button" onClick={abrirFacturasModal} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              📚 Ver Facturas Ingresadas
            </button>
          </div>
        </div>
      </div>

      {!factura && (
        <>
          <input type="file" accept="image/*,application/pdf" onChange={handleFile} className="hidden" id="fileInput" />
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('fileInput')?.click()}
            className={`max-w-3xl mx-auto bg-white dark:bg-slate-900/90 border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${dragOver ? 'border-emerald-500 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30' : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500'}`}
          >
            {scanning ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="animate-spin w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">Escaneando factura con IA...</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Extrayendo datos, costos e IMEIs</p>
              </div>
            ) : (
              <>
                <div className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400 w-16 h-16 rounded-2xl mx-auto mb-4 grid place-items-center">
                  <Upload className="w-8 h-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Arrastra aquí tu factura de compra o haz clic para seleccionarla</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Compatible con RIDE PDF, archivos XML electrónicos del SRI o fotografías nítidas (JPG, PNG).
                </p>
                <button type="button" className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg shadow-emerald-950/25 mt-5">
                  📤 Seleccionar archivo de factura
                </button>
              </>
            )}
          </div>

          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">①</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Lectura Multimodal IA + SRI</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Extrae proveedor, RUC, autorización de 49 dígitos, descuentos y fletes.</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">②</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Detección de IMEIs y Series</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Identifica automáticamente los seriales de celulares para ingreso directo al Kardex.</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400">③</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Partida Doble Automática</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Registra inventario, IVA compras crédito fiscal (15%) y cuentas por pagar en el Plan de Cuentas.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {factura && (
        <div>
          <div className="bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-5 mb-6">
            <h2 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3">Cabecera de Factura (SRI)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">Proveedor</label>
                <input value={factura.proveedor} onChange={(e) => setFactura({ ...factura, proveedor: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">RUC</label>
                <input value={factura.rucProveedor} onChange={(e) => setFactura({ ...factura, rucProveedor: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">N° Factura</label>
                <input value={factura.numeroFactura} onChange={(e) => setFactura({ ...factura, numeroFactura: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">Fecha Emisión</label>
                <input type="date" value={factura.fechaEmision} onChange={(e) => setFactura({ ...factura, fechaEmision: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">Clave de Autorización SRI</label>
                <input value={factura.numeroAutorizacion} onChange={(e) => setFactura({ ...factura, numeroAutorizacion: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-xs font-mono" placeholder="49 dígitos" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-600 dark:text-slate-400">Total Factura (documento)</label>
                <input type="number" step="0.01" value={factura.totalFactura} onChange={(e) => setFactura({ ...factura, totalFactura: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono" />
              </div>
            </div>
          </div>

          <div className="bg-slate-100/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden mb-6">
            <table className="w-full table-auto text-xs border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-slate-800 dark:text-slate-100">
                <tr>
                  <th className="px-2 py-2.5 text-left text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider min-w-[210px] max-w-[260px]">Cód. / Producto</th>
                  <th className="px-2 py-2.5 text-center text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Cant.</th>
                  <th className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Costo Lista ($)</th>
                  <th className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Dscto ($)</th>
                  <th className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Costo Neto Unit. ($)</th>
                  <th className="px-2 py-2.5 text-center text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">Margen %</th>
                  <th className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">P. Venta Sin IVA ($)</th>
                  <th className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">P.V.P. +IVA 15% ($)</th>
                  <th className="px-2 py-2.5 text-center text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">IMEI / SERIE</th>
                  <th className="px-2 py-2.5 text-center text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={idx} className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-100">
                    <div className="flex items-start gap-2">
                      <span className="text-slate-600 dark:text-slate-400 text-xs font-mono block">{it.codigoProveedor || '-'}</span>
                      <div className="flex-1">
                        <textarea rows={2} value={it.descripcion} onChange={(e) => updateItem(idx, 'descripcion', e.target.value)} className="w-full min-w-[210px] max-w-[260px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm focus:border-blue-500" />
                        <div className="mt-1">
                          {it.categoriaMargen === 'EQUIPO'
                            ? <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/30 text-blue-400">📱 Equipo (20%)</span>
                            : <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400">🔧 Repuesto/Acc. (25%)</span>}
                        </div>
                      </div>
                      <span className="ml-1">{getTipoBadge(it)}</span>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <input type="number" value={it.cantidad} onChange={(e) => updateItem(idx, 'cantidad', e.target.value)} className="w-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-center px-1.5 py-1 text-xs font-mono" />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input type="number" step="0.01" value={it.precioUnitarioLista} onChange={(e) => updateItem(idx, 'precioUnitarioLista', e.target.value)} className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-right px-1.5 py-1 text-xs" />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input type="number" step="0.01" value={it.descuentoLineaUsd} onChange={(e) => updateItem(idx, 'descuentoLineaUsd', e.target.value)} className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-right px-1.5 py-1 text-xs" />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">{it.costoNetoDisplay || '0.00'}</span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <input type="number" step="0.01" value={it.margen} onChange={(e) => updateItem(idx, 'margen', e.target.value)} className="w-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-center px-1.5 py-1 text-xs font-mono" />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input type="number" step="0.01" value={it.precioVentaSugerido} onChange={(e) => updateItem(idx, 'precioVentaSugerido', e.target.value)} className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-right px-1.5 py-1 text-xs" />
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <input type="number" step="0.01" value={it.precioConIva} onChange={(e) => updateItem(idx, 'precioConIva', e.target.value)} className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-right px-1.5 py-1 text-xs" />
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    {getSeriesButton(it)}
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <button type="button" onClick={() => eliminarLinea(idx)} className="text-rose-700 dark:text-rose-400 hover:text-red-300" title="Eliminar línea">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Panel de Retención y Pago (SRI) */}
          <div className={`bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 mb-6 ${aplicarRetencion ? 'border-emerald-200 dark:border-emerald-800' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Retención y Pago SRI</h2>
              <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={aplicarRetencion} onChange={(e) => setAplicarRetencion(e.target.checked)} className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500" />
                Calcular retención automática al guardar compra
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <div className="space-y-2">
                  <div className="flex items-start gap-3 border rounded-lg p-3 cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-emerald-500">
                    <input type="radio" name="condPago" value="CREDITO" checked={condicionPago === 'CREDITO'} onChange={(e) => setCondicionPago('CREDITO')} className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">A Crédito</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Cuenta por pagar proveedor</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 border rounded-lg p-3 cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-emerald-500">
                    <input type="radio" name="condPago" value="CONTADO" checked={condicionPago === 'CONTADO'} onChange={(e) => setCondicionPago('CONTADO')} className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Pagada de Contado</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Liquidación inmediata al proveedor</div>
                    </div>
                  </div>
                  {condicionPago === 'CONTADO' && (
                    <div className="mt-3">
                      <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Medio de pago</label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center gap-2 cursor-pointer border rounded-lg p-2 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-500">
                          <input type="radio" name="medioPago" value="TRANSFERENCIA" checked={medioPago === 'TRANSFERENCIA'} onChange={(e) => setMedioPago('TRANSFERENCIA')} className="w-3 h-3 text-emerald-600" />
                          <span>Transferencia Bancaria</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer border rounded-lg p-2 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-500">
                          <input type="radio" name="medioPago" value="EFECTIVO" checked={medioPago === 'EFECTIVO'} onChange={(e) => setMedioPago('EFECTIVO')} className="w-3 h-3 text-emerald-600" />
                          <span>Efectivo Caja</span>
                        </label>
                      </div>
                      {medioPago === 'TRANSFERENCIA' && (
                        <div className="mt-3 space-y-2">
                          <div>
                            <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">N° Comprobante / Referencia *</label>
                            <input type="text" placeholder="Ej. 98451230" value={referenciaPago} onChange={(e) => setReferenciaPago(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-600 focus:ring-emerald-500" />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Banco / Cuenta Origen</label>
                            <input type="text" placeholder="Ej. Banco Pichincha, Produbanco..." value={bancoOrigen} onChange={(e) => setBancoOrigen(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-600 focus:ring-emerald-500" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                {aplicarRetencion && (
                  <>
                    <div className="flex items-start gap-3 border rounded-lg p-3 cursor-pointer bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-emerald-500">
                      <input type="checkbox" checked={proveedorEspecial} onChange={(e) => setProveedorEspecial(e.target.checked)} className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <div>
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Proveedor Contribuyente Especial</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Retención IVA 0%</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 border rounded-lg bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">${retRenta.toFixed(2)}</div>
                        <div>Ret. Renta (2% / 1%)</div>
                      </div>
                      <div className="p-2 border rounded-lg bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">${retIva.toFixed(2)}</div>
                        <div>Ret. IVA (30%)</div>
                      </div>
                      <div className="p-2 border rounded-lg bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300">
                        <div className="font-bold text-amber-700 dark:text-amber-400">${totalRetenido.toFixed(2)}</div>
                        <div>Total Retenido</div>
                      </div>
                      <div className="p-2 border rounded-lg bg-sky-50 dark:bg-sky-950/20 border-sky-200 dark:border-sky-900 text-sky-800 dark:text-sky-300">
                        <div className="font-bold text-sky-700 dark:text-sky-400">${netoPagar.toFixed(2)}</div>
                        <div>Neto a Pagar Proveedor</div>
                      </div>
                    </div>
                  </>
                )}
                {!aplicarRetencion && (
                  <div className="p-3 border rounded-lg bg-slate-100 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 text-center">
                    Sin retención · Pago por saldo pendiente
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Cuadre contra Factura</h2>
              <span className={`text-xs font-bold ${cuadreOk ? 'text-emerald-400' : cuadreWarning ? 'text-amber-400' : 'text-rose-400'}`}>
                {cuadreOk ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Cuadre OK
                  </>
                ) : cuadreWarning ? (
                  <>
                    <AlertCircle className="w-3 h-3 mr-1" /> Diferencia por redondeo: ${formatear2(diferencia)} (Permitido)
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3 h-3 mr-1" /> Diferencia: ${formatear2(diferencia)}
                  </>
                )}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-right">
              <div>
                <div className="text-xs text-slate-600 dark:text-slate-400">Subtotal Neto</div>
                <div className="font-mono text-sm">${formatear2(subtotal)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-600 dark:text-slate-400">IVA 15%</div>
                <div className="font-mono text-sm">${formatear2(iva)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-600 dark:text-slate-400">Total Calculado</div>
                <div className="font-mono text-sm text-emerald-700 dark:text-emerald-400">${formatear2(total)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-600 dark:text-slate-400">Total Factura (SRI)</div>
                <input type="number" step="0.01" value={factura.totalFactura} onChange={(e) => setFactura({ ...factura, totalFactura: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-right font-mono text-sm text-slate-600 dark:text-slate-300" />
              </div>
            </div>
            {bloquearConfirmar && totalFacturaInvoice > 0 && (
              <div className="mt-2 p-2 bg-rose-900/20 border border-rose-500/30 rounded text-xs text-rose-300">
                El total calculado (${formatear2(total)}) no coincide con el total de la factura (${formatear2(totalFacturaInvoice)}). Revisa montos y descuentos antes de confirmar.
              </div>
            )}
          </div>

          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Button type="button" onClick={agruparLineasIguales} className="text-sm" variant="outline">
                <Minimize2 className="w-3 h-3 mr-1" /> Unir líneas iguales
              </Button>
              <Button type="button" onClick={agregarLinea} className="text-sm" variant="outline">
                <Plus className="w-3 h-3 mr-1" /> Agregar línea manual
              </Button>
            </div>
            <Button className="mt-0" disabled={saving || bloquearConfirmar} onClick={confirmar}>
              {saving ? 'Guardando...' : `Confirmar e ingresar ${items.length} item(s)`}
            </Button>
          </div>
        </div>
      )}

      {facturasModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-4xl p-6 max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Facturas de Compra Ingresadas</h3>
              <button type="button" onClick={() => setFacturasModal({ open: false, items: [], loading: false })} className="text-slate-600 dark:text-slate-400 hover:text-slate-200">✕</button>
            </div>
            {facturasModal.loading ? (
              <div className="text-slate-600 dark:text-slate-400 text-sm">Cargando...</div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-slate-800 dark:text-slate-100">
                  <tr>
                    <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">Fecha</th>
                    <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">N° Factura</th>
                    <th className="px-3 py-2 text-left text-slate-600 dark:text-slate-400">Proveedor / RUC</th>
                    <th className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">Total ($)</th>
                    <th className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">Items</th>
                    <th className="px-3 py-2 text-center text-slate-600 dark:text-slate-400">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(facturasModal.items || []).map((f) => (
                    <tr key={f.id} className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{f.fechaEmision ? String(f.fechaEmision) : '-'}</td>
                      <td className="px-3 py-2 font-mono text-slate-900 dark:text-white">{f.numeroFactura}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{f.proveedor} / {f.rucProveedor}</td>
                      <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">${Number(f.totalFactura || 0).toFixed(2)}</td>
                      <td className="px-3 py-2 text-center text-slate-600 dark:text-slate-300">{f.cantidadItems}</td>
                      <td className="px-3 py-2 text-center">
                        <button type="button" onClick={() => anularFactura(f.id)} className="px-2 py-1 rounded text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20">
                          🗑️ Anular
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {seriesModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{seriesModal.titulo}</h3>
              <button type="button" onClick={closeSeriesModal} className="text-slate-600 dark:text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {seriesModal.series.map((s, si) => (
                <div key={si} className="flex gap-2">
                  <input value={s} onChange={(e) => updateSerie(seriesModal.itemIdx, si, e.target.value)} className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm font-mono" placeholder={`IMEI ${si + 1}`} />
                  <button type="button" onClick={() => {
                    const next = [...seriesModal.series];
                    next.splice(si, 1);
                    setSeriesModal({ ...seriesModal, series: next });
                  }} className="text-rose-700 dark:text-rose-400 hover:text-red-300">×</button>
                </div>
              ))}
              <button type="button" onClick={() => {
                setSeriesModal({ ...seriesModal, series: [...seriesModal.series, ''] });
              }} className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-300 text-xs px-2 py-1 border border-emerald-500/30 rounded flex items-center gap-1">
                <Plus className="w-3 h-3" /> Agregar IMEI
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button onClick={closeSeriesModal} variant="outline">Cancelar</Button>
              <Button onClick={guardarSeries}>Guardar Series</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
