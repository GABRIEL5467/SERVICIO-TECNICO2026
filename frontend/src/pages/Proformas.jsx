import { useState, useEffect } from 'react';
import { ordenesAPI, proformasAPI, repuestosAPI } from '../services/api';
import SelectorSeriesSalidaModal from '../components/proformas/SelectorSeriesSalidaModal';
import { fetchPdfBlob } from '../utils/pdfDownloader';
import PdfViewerModal from '../components/proformas/PdfViewerModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Input, Label, Select } from '../components/ui';
import { Truck, Plus, FileText, CheckCircle, Save, AlertCircle, Trash2, CreditCard, X, Download, Share2, Mail, Eye, Edit3, DollarSign, Percent, RefreshCw } from 'lucide-react';
import { recalcularDesdeCostoOMargen, recalcularDesdePrecioSinIva, recalcularDesdePrecioConIva, formatear2, formatear4, parseNumero, obtenerColorMargen, obtenerEtiquetaMargen } from '../utils/finanzasErp';

const tipoLabels = { MANO_DE_OBRA: 'Mano de Obra', REPUESTO: 'Repuesto' };

const estadoColors = {
  APROBADA: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-400' },
  RECHAZADA: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-400' },
  ENVIADA: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-400' },
  BORRADOR: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-400' },
};

const estadoAccent = {
  APROBADA: 'border-l-emerald-400',
  RECHAZADA: 'border-l-rose-400',
  ENVIADA: 'border-l-blue-400',
  BORRADOR: 'border-l-amber-400',
};

export default function Proformas() {
  const [ordenes, setOrdenes] = useState([]);
  const [proformas, setProformas] = useState([]);
  const [detalles, setDetalles] = useState([]);
  const [form, setForm] = useState({ ordenId: '', descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '', margen: '25' });
  const [calculoDetalle, setCalculoDetalle] = useState({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
  const [ivaPorcentaje, setIvaPorcentaje] = useState('15');
  const [validezDias, setValidezDias] = useState('30');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addToast } = useToast();
  const [serieModal, setSerieModal] = useState({ open: false, proforma: null });
  const [pdf, setPdf] = useState(null);
  const [repuestos, setRepuestos] = useState([]);
  const [busquedaRepuesto, setBusquedaRepuesto] = useState('');
  const [resultadosRepuesto, setResultadosRepuesto] = useState([]);
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const [repuestoSeleccionado, setRepuestoSeleccionado] = useState(null);

  const puedeCrear = user.rol === 'ADMIN' || user.rol === 'RECEPCION';

  useEffect(() => {
    if (form.tipo !== 'REPUESTO') {
      setRepuestos([]);
      setResultadosRepuesto([]);
      setBusquedaRepuesto('');
      setRepuestoSeleccionado(null);
      return;
    }
    let cancelado = false;
    const cargar = async () => {
      try {
        const resp = await repuestosAPI.listar();
        if (!cancelado) setRepuestos(resp.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
    return () => { cancelado = true; };
  }, [form.tipo]);

  useEffect(() => {
    const q = busquedaRepuesto.trim().toLowerCase();
    if (!q) {
      setResultadosRepuesto([]);
      return;
    }
    setResultadosRepuesto(
      repuestos
        .filter((r) =>
          (r.nombre || '').toLowerCase().includes(q) ||
          (r.codigo || '').toLowerCase().includes(q) ||
          (r.sku || '').toLowerCase().includes(q)
        )
        .slice(0, 10)
    );
  }, [busquedaRepuesto, repuestos]);

  const seleccionarRepuesto = (r) => {
    const costoPromedio = parseNumero(r.costoPromedio || r.precioUnitario || 0);
    const c = recalcularDesdeCostoOMargen(costoPromedio, 25);
    setForm((prev) => ({
      ...prev,
      repuestoId: r.id,
      descripcion: prev.descripcion || r.nombre,
      precioUnitario: String(costoPromedio),
      precioVentaSinIva: formatear2(c.precioSinIva),
      precioVentaConIva: formatear2(c.precioConIva),
      margen: '25',
    }));
    setCalculoDetalle({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setRepuestoSeleccionado(r);
    setBusquedaRepuesto(r.nombre);
    setMostrarResultados(false);
  };

  const limpiarRepuesto = () => {
    setForm((prev) => ({ ...prev, repuestoId: '', precioUnitario: '', precioVentaSinIva: '', precioVentaConIva: '', margen: '25' }));
    setRepuestoSeleccionado(null);
    setBusquedaRepuesto('');
    setResultadosRepuesto([]);
    setMostrarResultados(false);
    setCalculoDetalle({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
  };

  const handleCambiarMargenProforma = (valor) => {
    const m = parseNumero(valor) || 25;
    setForm((prev) => ({ ...prev, margen: String(m) }));
    const costo = parseNumero(form.precioUnitario || 0);
    const c = recalcularDesdeCostoOMargen(costo, m);
    setCalculoDetalle({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva) }));
  };

  const handleCambiarPrecioSinIvaProforma = (valor) => {
    const p = parseNumero(valor);
    const costo = parseNumero(form.precioUnitario || 0);
    const c = recalcularDesdePrecioSinIva(costo, p);
    setCalculoDetalle({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva), margen: formatear2(c.margenRealPct) }));
  };

  const handleCambiarPrecioConIvaProforma = (valor) => {
    const p = parseNumero(valor);
    const costo = parseNumero(form.precioUnitario || 0);
    const c = recalcularDesdePrecioConIva(costo, p);
    setCalculoDetalle({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva), margen: formatear2(c.margenRealPct) }));
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [oResp, pResp] = await Promise.all([ordenesAPI.listar(), proformasAPI.listar()]);
      setOrdenes(oResp.data || []);
      setProformas(pResp.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAgregarDetalle = () => {
    let descripcion = form.descripcion;
    let precioUnitario = form.precioUnitario;
    let cantidad = form.cantidad;

    if (form.tipo === 'REPUESTO' && repuestoSeleccionado) {
      descripcion = descripcion || repuestoSeleccionado.nombre;
      precioUnitario = precioUnitario || (repuestoSeleccionado.precioUnitario != null ? String(repuestoSeleccionado.precioUnitario) : '');
      cantidad = cantidad || '1';
    }

    if (!descripcion || !precioUnitario || !cantidad) {
      addToast({ title: 'Campos incompletos', description: 'Completa descripcion, cantidad y precio', variant: 'destructive' });
      return;
    }
    if (form.tipo === 'REPUESTO' && !form.repuestoId) {
      addToast({ title: 'Repuesto requerido', description: 'Busca y selecciona un repuesto del inventario', variant: 'destructive' });
      return;
    }
    const nuevoDetalle = {
      id: Date.now(),
      tipo: form.tipo,
      descripcion: form.descripcion,
      cantidad: parseInt(form.cantidad),
      precioUnitario: form.tipo === 'REPUESTO' ? (parseFloat(form.precioVentaSinIva) || parseFloat(form.precioUnitario)) : parseFloat(form.precioUnitario),
      repuestoId: form.tipo === 'REPUESTO' ? (form.repuestoId || null) : null,
      margenRealPorcentaje: form.tipo === 'REPUESTO' ? (parseFloat(form.margen) || 25) : null,
      precioVentaSinIva: form.tipo === 'REPUESTO' ? (parseFloat(form.precioVentaSinIva) || null) : null,
      precioVentaConIva: form.tipo === 'REPUESTO' ? (parseFloat(form.precioVentaConIva) || null) : null,
      utilidadUsd: form.tipo === 'REPUESTO' ? (parseFloat(calculoDetalle.utilidadUsd) || null) : null,
      recargoCostoPorcentaje: form.tipo === 'REPUESTO' ? (parseFloat(calculoDetalle.recargoCostoPct) || null) : null,
    };
    setDetalles([...detalles, nuevoDetalle]);
    setForm({ ordenId: form.ordenId, descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '', margen: '25', precioVentaSinIva: '', precioVentaConIva: '' });
    setRepuestoSeleccionado(null);
    setBusquedaRepuesto('');
    setResultadosRepuesto([]);
    setMostrarResultados(false);
    setCalculoDetalle({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
  };

  const handleEliminarDetalle = (id) => setDetalles(detalles.filter((d) => d.id !== id));

  const handleCrearProforma = async () => {
    const faltan = [];
    if (!form.ordenId) faltan.push('orden de servicio');
    if (detalles.length === 0) faltan.push('al menos un detalle');
    if (faltan.length > 0) {
      addToast({
        title: 'Datos incompletos',
        description: `Falta seleccionar: ${faltan.join(', ')}`,
        variant: 'destructive',
      });
      return;
    }
    try {
      const response = await proformasAPI.crear({
        ordenId: parseInt(form.ordenId),
        validezDias: parseInt(validezDias) || 30,
        ivaPorcentaje: parseFloat(ivaPorcentaje) || 15,
        detalles: detalles.map((d) => ({
          tipo: d.tipo, descripcion: d.descripcion, cantidad: d.cantidad,
          precioUnitario: d.precioUnitario, repuestoId: d.repuestoId,
          margenRealPorcentaje: d.margenRealPorcentaje,
          precioVentaSinIva: d.precioVentaSinIva,
          precioVentaConIva: d.precioVentaConIva,
          utilidadUsd: d.utilidadUsd,
          recargoCostoPorcentaje: d.recargoCostoPorcentaje,
        })),
      });
      setDetalles([]);
      setForm({ ordenId: '', descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '' });
      setRepuestoSeleccionado(null);
      setBusquedaRepuesto('');
      setResultadosRepuesto([]);
      setMostrarResultados(false);
      cargarDatos();
      if (response.data?.whatsappLink) {
        window.open(response.data.whatsappLink, '_blank');
      }
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleAprobar = async (id) => {
    const proforma = proformas.find((p) => p.id === id);
    const requiereSeries = (proforma?.detalles || []).some((d) => d.requiereSerie);

    if (requiereSeries) {
      setSerieModal({ open: true, proforma });
      return;
    }

    if (!window.confirm('¿Estas seguro de aprobar esta proforma? Se descontara stock de repuestos.')) return;
    try {
      await proformasAPI.aprobar(id);
      cargarDatos();
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleAprobarConSeries = (response) => {
    setSerieModal({ open: false, proforma: null });
    addToast({ title: 'Proforma aprobada', description: 'Series asignadas y stock descontado correctamente', variant: 'success' });
    if (response?.id) {
      setProformas((prev) => prev.map((p) => (p.id === response.id ? response : p)));
    }
    cargarDatos();
  };

  const handleRechazar = async (id) => {
    if (!window.confirm('¿Estas seguro de rechazar esta proforma?')) return;
    try {
      await proformasAPI.rechazar(id);
      cargarDatos();
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleEliminarProforma = async (id) => {
    if (!window.confirm('¿Estas seguro de eliminar esta proforma?')) return;
    try {
      await proformasAPI.eliminar(id);
      cargarDatos();
      addToast({ title: 'Proforma eliminada', description: 'La proforma se ha eliminado correctamente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleVerPDF = async (id) => {
    try {
      const { blob, filename } = await fetchPdfBlob(proformasAPI.pdfProforma(id));
      setPdf({ blob, nombre: filename });
    } catch (err) {
      addToast({ title: 'Error generando PDF', description: err.message || 'No se pudo generar el PDF', variant: 'destructive' });
    }
  };

  const subtotal = detalles.reduce((sum, d) => sum + d.cantidad * (d.precioVentaSinIva != null ? d.precioVentaSinIva : d.precioUnitario), 0);
  const ivaMonto = subtotal * (parseFloat(ivaPorcentaje) / 100);
  const total = subtotal + ivaMonto;

  const estadoBadge = (estado) => {
    const c = estadoColors[estado] || estadoColors.BORRADOR;
    return `${c.bg} ${c.text} ${c.border}`;
  };

  const formatFecha = (fecha) => {
    if (!fecha) return '-';
    return fecha.slice(0, 16).replace('T', ' ');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center animate-pulse">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Cargando proformas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 pt-16 pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3 mb-2 md:mb-0">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Proformas / Cotizaciones</h1>
              <p className="text-sm text-muted-foreground">Crear y gestionar cotizaciones de servicio</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            {puedeCrear && (
              <Button onClick={() => { }} className="shadow-lg">
                <Plus className="w-4 h-4" />
                Nueva Proforma
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="relative overflow-hidden rounded-2xl p-6 border-transparent bg-gradient-to-br from-primary to-primary/70 text-white shadow-xl">
            <div className="absolute right-4 top-4 opacity-20">📋</div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Total Proformas</p>
            <p className="text-3xl font-bold text-white">{proformas.length}</p>
          </div>
          <div className="relative overflow-hidden rounded-2xl p-6 border-transparent bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-xl">
            <div className="absolute right-4 top-4 opacity-20">✅</div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Aprobadas</p>
            <p className="text-3xl font-bold text-white">{proformas.filter((p) => p.estado === 'APROBADA').length}</p>
          </div>
          <div className="relative overflow-hidden rounded-2xl p-6 border-transparent bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-xl">
            <div className="absolute right-4 top-4 opacity-20">❌</div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Rechazadas</p>
            <p className="text-3xl font-bold text-white">{proformas.filter((p) => p.estado === 'RECHAZADA').length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <Card className="relative overflow-hidden border border-input shadow-sm">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mt-12 -mr-12" />
              <CardHeader className="bg-[#1e293b] border-b border-[#334155] rounded-t-xl">
                <CardTitle className="text-sm font-bold text-[#94a3b8] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#94a3b8]" /> Constructor de Proforma
                </CardTitle>
                <CardDescription className="text-[#94a3b8]/90">Agrega los detalles de la cotizacion</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 bg-background rounded-b-xl border-t-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="md:col-span-2 space-y-2 flex items-end gap-3">
                    <div className="flex-1 space-y-2">
                      <Label>Orden de Servicio</Label>
                      <Select value={form.ordenId} onChange={(e) => setForm({ ...form, ordenId: e.target.value })}>
                        <option value="">Seleccionar orden...</option>
                        {ordenes.map((o) => <option key={o.id} value={o.id}>#{o.id} - {o.cliente}</option>)}
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                      <option value="MANO_DE_OBRA">Mano de Obra</option>
                      <option value="REPUESTO">Repuesto</option>
                    </Select>
                  </div>
                  {form.tipo === 'REPUESTO' && (
                    <div className="space-y-2">
                      <Label>Repuesto (inventario)</Label>
                      <div className="relative">
                        <Input
                          value={repuestoSeleccionado ? repuestoSeleccionado.nombre : busquedaRepuesto}
                          onChange={(e) => {
                            setRepuestoSeleccionado(null);
                            setForm((prev) => ({ ...prev, repuestoId: '' }));
                            setBusquedaRepuesto(e.target.value);
                            setMostrarResultados(true);
                          }}
                          onFocus={() => setMostrarResultados(true)}
                          onBlur={() => setTimeout(() => setMostrarResultados(false), 150)}
                          placeholder="Buscar por nombre, código o SKU..."
                          autoComplete="off"
                        />
                        {repuestoSeleccionado && (
                          <button
                            type="button"
                            onClick={limpiarRepuesto}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-destructive transition-colors"
                            title="Limpiar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                        {mostrarResultados && resultadosRepuesto.length > 0 && (
                          <div className="absolute z-20 mt-1 w-full rounded-lg border border-input bg-card shadow-lg max-h-60 overflow-auto">
                            {resultadosRepuesto.map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => seleccionarRepuesto(r)}
                                className="w-full text-left px-4 py-2 hover:bg-muted flex items-center justify-between gap-3"
                              >
                                <span>
                                  <span className="font-medium">{r.nombre}</span>
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    {r.codigo ? `#${r.codigo}` : ''}
                                    {r.sku ? ` · SKU ${r.sku}` : ''}
                                  </span>
                                </span>
                                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <span className="font-mono">Stock: {r.stock}</span>
                                  {r.requiereSerie && <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">SERIE</span>}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {mostrarResultados && busquedaRepuesto.trim() && resultadosRepuesto.length === 0 && (
                          <div className="absolute z-20 mt-1 w-full rounded-lg border border-input bg-card shadow-lg px-4 py-3 text-sm text-muted-foreground">
                            Sin resultados en el inventario
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Descripcion</Label>
                    <div className="relative">
                      <Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Ej: Cambio de aceite" />
                      {form.descripcion && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, descripcion: '' })}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-destructive transition-colors"
                          title="Limpiar"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Cantidad</Label>
                    <Input type="number" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <div className="space-y-2">
                      <Label>Precio Unitario</Label>
                      <Input type="number" step="0.01" value={form.precioUnitario} onChange={(e) => setForm({ ...form, precioUnitario: e.target.value })} />
                    </div>
                  </div>
                  {form.tipo === 'REPUESTO' && (
                    <div className="md:col-span-2 rounded-xl border border-slate-700 bg-slate-950/40 p-3 mt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="w-4 h-4 text-emerald-400" />
                        <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wiser">Calculo Financiero (Repuesto)</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wider text-blue-400">Margen Real % (Sobre Venta)</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={form.margen}
                            onChange={(e) => handleCambiarMargenProforma(e.target.value)}
                            className="w-full text-xs bg-slate-800 border border-blue-500/30 rounded px-2 py-1 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wider text-slate-400">Recargo / Markup % (Costo)</Label>
                          <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-1 rounded">{calculoDetalle.recargoCostoPct}%</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wider text-purple-400">Precio Venta (Sin IVA)</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={form.precioVentaSinIva}
                            onChange={(e) => handleCambiarPrecioSinIvaProforma(e.target.value)}
                            className="w-full text-xs bg-slate-800 border border-purple-500/30 rounded px-2 py-1 focus:ring-purple-500 focus:border-purple-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wider text-emerald-400">PVP Con IVA 15%</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={form.precioVentaConIva}
                            onChange={(e) => handleCambiarPrecioConIvaProforma(e.target.value)}
                            className="w-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 rounded px-2 py-1 focus:ring-emerald-500 focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-700 bg-slate-900 p-2 mt-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Utilidad Neta / Unidad</span>
                          <span className="text-emerald-400 font-mono">+${calculoDetalle.utilidadUsd}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs mt-1">
                          <span className={`font-semibold ${obtenerColorMargen(parseNumero(form.margen))}`}>
                            {obtenerEtiquetaMargen(parseNumero(form.margen))}: {form.margen}%
                          </span>
                          <RefreshCw className="w-3 h-3 text-slate-500" title="Recalcular" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Detalles de la Proforma</h3>
                    <Button onClick={handleAgregarDetalle} className="w-auto shadow-lg bg-emerald-500 hover:bg-emerald-600 text-white">
                      <Plus className="w-4 h-4" />
                      Agregar Detalle
                    </Button>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-input bg-card">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#0F172A] text-[#94a3b8]">
                        <tr className="border-b border-[#334155]">
                          <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-[#94a3b8]">Tipo</th>
                          <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-[#94a3b8]">Descripcion</th>
                          <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-center text-[#94a3b8]">Cant.</th>
                          <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-right text-[#94a3b8]">P. Venta Sin IVA</th>
                          <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-center text-[#94a3b8]">Accion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {detalles.map((d) => (
                          <tr key={d.id} className={`hover:bg-muted/50 transition-colors group border-b border-border/50`}>
                            <td className="px-6 py-4 text-foreground text-sm">{tipoLabels[d.tipo]}</td>
                            <td className="px-6 py-4 text-foreground text-sm">{d.descripcion}</td>
                            <td className="px-6 py-4 text-center text-foreground text-sm">{d.cantidad}</td>
                            <td className="px-6 py-4 text-right text-foreground text-sm">{d.precioVentaSinIva != null ? d.precioVentaSinIva.toFixed(2) : d.precioUnitario.toFixed(2)}</td>
                            <td className="px-6 py-4 text-center">
                              <button onClick={() => handleEliminarDetalle(d.id)} className="text-destructive hover:text-destructive/90" title="Eliminar">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {detalles.length > 0 && (
                    <div className="mt-4 p-5 rounded-xl border border-input bg-muted/50">
                      <div className="flex justify-between text-sm mb-1"><span className="text-muted-foreground">Subtotal:</span><span className="font-medium text-foreground">${subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between text-sm mb-1"><span className="text-muted-foreground">IVA ({ivaPorcentaje}%):</span><span className="font-medium text-foreground">${ivaMonto.toFixed(2)}</span></div>
                      <div className="flex justify-between text-sm font-bold"><span className="text-muted-foreground">Total:</span><span className="text-primary">${total.toFixed(2)}</span></div>
                    </div>
                  )}

                  <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Validez (dias)</Label>
                      <Input type="number" value={validezDias} onChange={(e) => setValidezDias(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>IVA (%)</Label>
                      <Input type="number" step="0.01" value={ivaPorcentaje} onChange={(e) => setIvaPorcentaje(e.target.value)} />
                    </div>
                  </div>

                  {puedeCrear && (
                    <div className="flex justify-end mt-6">
                      <Button onClick={handleCrearProforma} className="w-auto shadow-lg bg-primary hover:bg-primary/90">
                        <Save className="w-4 h-4" />
                        Crear Proforma
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card className="relative overflow-hidden border border-input shadow-sm">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-full blur-3xl -mt-10 -mr-10" />
              <CardHeader className="bg-[#1e293b] border-b border-[#334155] rounded-t-xl">
                <CardTitle className="text-sm font-bold text-[#94a3b8] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#94a3b8]" /> Proformas
                </CardTitle>
                <CardDescription className="text-[#94a3b8]/90">Listado de cotizaciones</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 p-0">
                <div className="space-y-3">
                  {proformas.map((p) => (
                    <div key={p.id} className={`p-5 rounded-xl border border-l-4 ${estadoAccent[p.estado] || 'border-l-slate-300'} border-input bg-card hover:bg-muted/50 transition-all`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="font-bold text-foreground">{p.numero}</span>
                          <span className="ml-2 text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded">Orden #{p.ordenId}</span>
                        </div>
                        <span className={`text-xs font-semibold px-2 py-1 rounded border ${estadoBadge(p.estado)}`}>{p.estado}</span>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground mb-4">
                        <div>Subtotal: ${p.subtotal?.toFixed(2) || '0.00'}</div>
                        <div>IVA: ${p.ivaMonto?.toFixed(2) || '0.00'}</div>
                        <div className="font-bold text-foreground">Total: ${p.total?.toFixed(2) || '0.00'}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleVerPDF(p.id)} className="flex-1 px-3 py-2 text-xs text-primary border border-primary/20 rounded-xl hover:bg-primary/5 transition-colors">
                          <Download className="w-3 h-3 mr-1.5" /> Ver PDF
                        </button>
                        {puedeCrear && p.estado !== 'APROBADA' && (
                          <button onClick={() => handleEliminarProforma(p.id)} className="flex-1 px-3 py-2 text-xs text-destructive border border-destructive/20 rounded-xl hover:bg-destructive/5 transition-colors">
                            <Trash2 className="w-3 h-3 mr-1.5" /> Eliminar
                          </button>
                        )}
                        {puedeCrear && (
                          <>
                            {p.estado === 'APROBADA' && (
                              <button onClick={() => handleRechazar(p.id)} className="flex-1 px-3 py-2 text-xs text-rose-600 border border-rose-200 rounded-xl hover:bg-rose-50 transition-colors">
                                Rechazar
                              </button>
                            )}
                            {(p.estado === 'RECHAZADA' || p.estado === 'BORRADOR' || p.estado === 'ENVIADA') && (
                              <>
                                <button onClick={() => handleAprobar(p.id)} className="flex-1 px-3 py-2 text-xs text-emerald-600 border border-emerald-200 rounded-xl hover:bg-emerald-50 transition-colors">
                                  {(p.detalles || []).some((d) => d.requiereSerie) ? 'Aprobar con Series' : 'Aprobar'}
                                </button>
                                {p.estado !== 'APROBADA' && (
                                  <button onClick={() => handleRechazar(p.id)} className="flex-1 px-3 py-2 text-xs text-rose-600 border border-rose-200 rounded-xl hover:bg-rose-50 transition-colors">
                                    Rechazar
                                  </button>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {proformas.length === 0 && (
                    <div className="mt-8 rounded-2xl border border-dashed border-input bg-primary/5 p-16 text-center">
                      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                        <Plus className="w-10 h-10 text-primary" />
                      </div>
                      <h3 className="text-xl font-bold text-foreground mb-2">Sin proformas registradas</h3>
                      <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
                        No hay cotizaciones creadas. Crea la primera para comenzar a generar propuestas de servicio.
                      </p>
                      {puedeCrear && (
                        <Button className="shadow-lg">
                          <Plus className="w-4 h-4" />
                          Crear Primera Proforma
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <SelectorSeriesSalidaModal
        isOpen={serieModal.open}
        proforma={serieModal.proforma}
        onClose={() => setSerieModal({ open: false, proforma: null })}
        onSuccess={handleAprobarConSeries}
      />
      <PdfViewerModal
        open={Boolean(pdf)}
        blob={pdf?.blob}
        nombreArchivo={pdf?.nombre}
        onClose={() => setPdf(null)}
      />
    </div>
  );
}
