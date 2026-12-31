import { useState, useEffect } from 'react';
import { repuestosAPI } from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Input, Label, Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { Box, Plus, Search, AlertCircle, Trash2, Edit3, Save, X, Barcode, DollarSign, Percent, RefreshCw } from 'lucide-react';
import { recalcularDesdeCostoOMargen, recalcularDesdePrecioSinIva, recalcularDesdePrecioConIva, formatear2, formatear4, obtenerColorMargen, obtenerEtiquetaMargen } from '../utils/finanzasErp';

const LOW_STOCK_THRESHOLD = 5;

export default function Repuestos() {
  const [repuestos, setRepuestos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nombre: '', codigo: '', sku: '', stock: '', precioUnitario: '', descripcion: '', proveedor: '', numeroFactura: '', requiereSerie: false, costoUltimaCompra: '', costoPromedio: '', precioVentaSinIva: '', precioVentaConIva: '', margenRealPorcentaje: '25', recargoCostoPorcentaje: '' });
  const [calculo, setCalculo] = useState({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
  const [codigoDetectado, setCodigoDetectado] = useState('');
  const [nombreExistente, setNombreExistente] = useState(false);
  const [search, setSearch] = useState('');
  const [openForm, setOpenForm] = useState(false);
  const { addToast } = useToast();
  const [seriesModal, setSeriesModal] = useState({ open: false, repuesto: null });
  const [seriesInput, setSeriesInput] = useState('');
  const [seriesList, setSeriesList] = useState([]);
  const [seriesSaving, setSeriesSaving] = useState(false);

  const handleAgregarSerieALista = () => {
    const ns = seriesInput.trim();
    if (!ns) return;
    if (seriesList.includes(ns)) {
      addToast({ title: 'Duplicado', description: 'Ese número de serie ya está en la lista', variant: 'destructive' });
      return;
    }
    setSeriesList([...seriesList, ns]);
    setSeriesInput('');
  };

  const handleQuitarSerie = (index) => {
    setSeriesList(seriesList.filter((_, i) => i !== index));
  };

  const handleGuardarSeries = async () => {
    if (!seriesModal.repuesto?.id || seriesList.length === 0) return;
    setSeriesSaving(true);
    try {
      await inventarioAPI.agregarSeries(seriesModal.repuesto.id, seriesList);
      setSeriesModal({ open: false, repuesto: null });
      setSeriesList([]);
      setSeriesInput('');
      addToast({ title: 'Series guardadas', description: `Se agregaron ${seriesList.length} número(s) de serie`, variant: 'success' });
      await cargarDatos();
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    } finally {
      setSeriesSaving(false);
    }
  };

  const parseNumero = (valor) => {
    if (valor === null || valor === undefined || valor === '') return 0;
    if (typeof valor === 'number') return valor;
    const s = String(valor).replace(/[$,]/g, '').trim();
    const n = parseFloat(s);
    return Number.isNaN(n) ? 0 : n;
  };

  const handleCambiarMargen = (valor) => {
    const m = parseNumero(valor) || 25;
    setForm((prev) => ({ ...prev, margenRealPorcentaje: String(m) }));
    const costo = parseNumero(form.costoPromedio || form.precioUnitario || 0);
    const c = recalcularDesdeCostoOMargen(costo, m);
    setCalculo({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva), recargoCostoPorcentaje: formatear2(c.recargoCostoPct) }));
  };

  const handleCambiarPrecioSinIva = (valor) => {
    const p = parseNumero(valor);
    const costo = parseNumero(form.costoPromedio || form.precioUnitario || 0);
    const c = recalcularDesdePrecioSinIva(costo, p);
    setCalculo({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva), margenRealPorcentaje: formatear2(c.margenRealPct), recargoCostoPorcentaje: formatear2(c.recargoCostoPct) }));
  };

  const handleCambiarPrecioConIva = (valor) => {
    const p = parseNumero(valor);
    const costo = parseNumero(form.costoPromedio || form.precioUnitario || 0);
    const c = recalcularDesdePrecioConIva(costo, p);
    setCalculo({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
    setForm((prev) => ({ ...prev, precioVentaSinIva: formatear2(c.precioSinIva), precioVentaConIva: formatear2(c.precioConIva), margenRealPorcentaje: formatear2(c.margenRealPct), recargoCostoPorcentaje: formatear2(c.recargoCostoPct) }));
  };

  useEffect(() => {
    cargarRepuestos();
  }, []);

  const cargarRepuestos = async () => {
    try {
      const response = await repuestosAPI.listar();
      setRepuestos(response.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      const nombre = form.nombre.trim();
      if (!nombre || editing) {
        setNombreExistente(false);
        setCodigoDetectado('');
        if (!editing) setForm((p) => ({ ...p, codigo: '' }));
        return;
      }
      try {
        const response = await repuestosAPI.buscarPorNombre(nombre);
        if (response.data) {
          setNombreExistente(true);
          setCodigoDetectado(response.data.codigo || '');
          setForm((p) => ({ ...p, codigo: response.data.codigo || '' }));
        } else {
          setNombreExistente(false);
          setCodigoDetectado('');
          if (!editing) setForm((p) => ({ ...p, codigo: '' }));
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setNombreExistente(false);
          setCodigoDetectado('');
          if (!editing) setForm((p) => ({ ...p, codigo: '' }));
        }
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [form.nombre, editing]);

  const lowStockCount = repuestos.filter((r) => (r.stock || 0) <= LOW_STOCK_THRESHOLD).length;
  const totalStock = repuestos.reduce((sum, r) => sum + (r.stock || 0), 0);
  const totalValue = repuestos.reduce((sum, r) => sum + (r.precioUnitario || 0) * (r.stock || 0), 0);

  const filtered = repuestos.filter((r) =>
    r.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (r.codigo && r.codigo.toLowerCase().includes(search.toLowerCase()))
  );

  const handleCrear = async (e) => {
    e.preventDefault();
    try {
      await repuestosAPI.crear({
        nombre: form.nombre, codigo: form.codigo || undefined, sku: form.sku || undefined,
        stock: parseInt(form.stock) || 0,
        precioUnitario: parseFloat(form.precioUnitario) || 0,
        descripcion: form.descripcion,
        proveedor: form.proveedor,
        numeroFactura: form.numeroFactura,
        requiereSerie: form.requiereSerie,
        costoUltimaCompra: parseFloat(form.costoUltimaCompra || form.precioUnitario || 0) || undefined,
        costoPromedio: parseFloat(form.costoPromedio || form.precioUnitario || 0) || undefined,
        precioVentaSinIva: parseFloat(form.precioVentaSinIva) || undefined,
        precioVentaConIva: parseFloat(form.precioVentaConIva) || undefined,
        margenRealPorcentaje: parseFloat(form.margenRealPorcentaje || 25) || undefined,
        recargoCostoPorcentaje: parseFloat(form.recargoCostoPorcentaje) || undefined,
      });
      setForm({ nombre: '', codigo: '', sku: '', stock: '', precioUnitario: '', descripcion: '', proveedor: '', numeroFactura: '', requiereSerie: false, costoUltimaCompra: '', costoPromedio: '', precioVentaSinIva: '', precioVentaConIva: '', margenRealPorcentaje: '25', recargoCostoPorcentaje: '' });
      setCalculo({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
      setCodigoDetectado('');
      setNombreExistente(false);
      setOpenForm(false);
      cargarRepuestos();
      addToast({ title: 'Repuesto agregado', description: 'El repuesto se ha agregado al inventario', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };
  const handleEditar = (repuesto) => {
    setEditing(repuesto.id);
    setForm({ nombre: repuesto.nombre, codigo: repuesto.codigo || '', sku: repuesto.sku || '', stock: String(repuesto.stock), precioUnitario: String(repuesto.precioUnitario), descripcion: repuesto.descripcion || '', proveedor: repuesto.proveedor || '', numeroFactura: repuesto.numeroFactura || '', requiereSerie: repuesto.requiereSerie || false, costoUltimaCompra: formatear2(repuesto.costoUltimaCompra), costoPromedio: formatear2(repuesto.costoPromedio), precioVentaSinIva: formatear2(repuesto.precioVentaSinIva), precioVentaConIva: formatear2(repuesto.precioVentaConIva), margenRealPorcentaje: formatear2(repuesto.margenRealPorcentaje), recargoCostoPorcentaje: formatear2(repuesto.recargoCostoPorcentaje) });
    const costo = parseNumero(repuesto.costoPromedio || repuesto.precioUnitario || 0);
    const c = recalcularDesdeCostoOMargen(costo, parseNumero(repuesto.margenRealPorcentaje) || 25);
    setCalculo({ precioSinIva: formatear2(c.precioSinIva), precioConIva: formatear2(c.precioConIva), utilidadUsd: formatear2(c.utilidadUsd), recargoCostoPct: formatear2(c.recargoCostoPct) });
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    try {
      await repuestosAPI.actualizar(editing, {
        nombre: form.nombre, codigo: form.codigo,
        stock: parseInt(form.stock) || 0,
        precioUnitario: parseFloat(form.precioUnitario) || 0,
        descripcion: form.descripcion,
        proveedor: form.proveedor,
        numeroFactura: form.numeroFactura,
        requiereSerie: form.requiereSerie,
        costoUltimaCompra: parseFloat(form.costoUltimaCompra) || undefined,
        costoPromedio: parseFloat(form.costoPromedio) || undefined,
        precioVentaSinIva: parseFloat(form.precioVentaSinIva) || undefined,
        precioVentaConIva: parseFloat(form.precioVentaConIva) || undefined,
        margenRealPorcentaje: parseFloat(form.margenRealPorcentaje) || undefined,
        recargoCostoPorcentaje: parseFloat(form.recargoCostoPorcentaje) || undefined,
      });
      setEditing(null);
      setForm({ nombre: '', codigo: '', sku: '', stock: '', precioUnitario: '', descripcion: '', proveedor: '', numeroFactura: '', requiereSerie: false, costoUltimaCompra: '', costoPromedio: '', precioVentaSinIva: '', precioVentaConIva: '', margenRealPorcentaje: '25', recargoCostoPorcentaje: '' });
      setCalculo({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' });
      cargarRepuestos();
      addToast({ title: 'Repuesto actualizado', description: 'Los cambios se han guardado correctamente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleCancelar = () => {
    setOpenForm(false);
    setEditing(null);
setForm({ nombre: '', codigo: '', sku: '', stock: '', precioUnitario: '', descripcion: '', proveedor: '', numeroFactura: '', requiereSerie: false });
  };

  const handleEliminar = async (id) => {
    if (!window.confirm('¿Eliminar este repuesto?')) return;
    try {
      await repuestosAPI.eliminar(id);
      cargarRepuestos();
      addToast({ title: 'Repuesto eliminado', description: 'El repuesto se ha eliminado del inventario', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto pt-3 px-5 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <Box className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Gestion de Inventario</h1>
            </div>
            <p className="text-sm text-muted-foreground">Repuestos y stock disponible</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar repuesto..." className="pl-10" />
            </div>
            <Button onClick={() => setOpenForm(true)} className="shadow-lg">
              <Plus className="w-4 h-4" />
              Nuevo Repuesto
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-3">
          <Card className="relative overflow-hidden px-5 py-3.5 bg-blue-600 dark:bg-blue-700 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-900 dark:text-white/90">Total Productos</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white">{repuestos.length}</div>
            </div>
          </Card>
          <Card className="relative overflow-hidden px-5 py-3.5 bg-emerald-500 dark:bg-emerald-600 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-900 dark:text-white/90">Stock Total</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white">{totalStock}</div>
            </div>
          </Card>
          <Card className="relative overflow-hidden px-5 py-3.5 bg-amber-500 dark:bg-amber-600 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-900 dark:text-white/90">Valor Inventario</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white">${totalValue.toLocaleString('es-CO')}</div>
            </div>
          </Card>
          <Card className="relative overflow-hidden px-5 py-3.5 bg-rose-500 dark:bg-rose-600 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-900 dark:text-white/90">Bajo Stock</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white">{lowStockCount}</div>
            </div>
          </Card>
        </div>

        {lowStockCount > 0 && (
          <div className="mb-8 rounded-lg border border-red-500/40 bg-red-950/40 p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-700 dark:text-rose-400" />
            <div>
              <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{lowStockCount} producto(s) con stock bajo o igual a {LOW_STOCK_THRESHOLD}</p>
              <p className="text-xs text-red-200/80">Revisa y reabastece el inventario</p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-l-4 border-l-emerald-500 border-input bg-[#0f172a] dark:bg-[#090d16] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#111827] border-b border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100">
                <tr>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 max-w-[230px]">Producto</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-center text-slate-600 dark:text-slate-400">Codigo</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-center text-slate-600 dark:text-slate-400 max-w-[115px]">SKU</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-center text-slate-600 dark:text-slate-400 max-w-[140px]">Series / IMEI</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-center text-slate-600 dark:text-slate-400">Stock</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400">P. Venta Sin IVA</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400">PVP Con IVA 15%</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400">Utilidad $</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400">Margen %</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400">Recargo %</th>
                  <th className="px-2.5 py-2 font-medium text-xs uppercase tracking-wider text-right text-slate-600 dark:text-slate-400 sticky right-0 bg-[#111827] z-10">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filtered.length > 0 ? (
                  filtered.map((r) => {
                    const isLow = (r.stock || 0) <= LOW_STOCK_THRESHOLD;
                    return (
                      <tr key={r.id} className={`hover:bg-slate-800/30 transition-colors group ${isLow ? 'border-l-2 border-l-red-500 bg-red-950/10' : 'border-b border-slate-200 dark:border-slate-800/50'}`}>
                        <td className="px-2.5 py-2 max-w-[230px] text-slate-800 dark:text-slate-100">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
                              <Box className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-white truncate">{r.nombre}</p>
                              <p className="text-xs text-slate-500">
                                #{r.id}
                                {r.requiereSerie && (
                                  <span className="ml-1 rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">SERIE</span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md">{r.codigo || '-'}</span>
                        </td>
                        <td className="px-2.5 py-2 text-center max-w-[115px]">
                          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md truncate block" title={r.sku || ''}>{r.sku || '-'}</span>
                        </td>
                        <td className="px-2.5 py-2 text-center max-w-[140px]">
                          {Boolean(r.seriesDisponibles) && r.seriesDisponibles.length > 0 ? (
                            <div className="flex flex-col items-center justify-center gap-1">
                              {r.seriesDisponibles.slice(0, 3).map((s, si) => (
                                <span key={si} className="font-mono text-[11px] text-emerald-300 bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/30 truncate w-24" title={s}>{s}</span>
                              ))}
                              {r.seriesDisponibles.length > 3 ? (
                                <span className="text-[10px] text-slate-600 dark:text-slate-400">+{r.seriesDisponibles.length - 3}</span>
                              ) : null}
                            </div>
                          ) : r.requiereSerie ? (
                            <span className="text-[10px] text-rose-700 dark:text-rose-400">Sin series</span>
                          ) : (
                            <span className="text-[10px] text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            isLow ? 'bg-red-500/20 border-red-500/50 text-red-300' : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isLow ? 'bg-red-500' : 'bg-emerald-500'}`} />
                            {r.stock}
                          </span>
                        </td>
                        <td className="px-2.5 py-2 text-right text-slate-600 dark:text-slate-300 tabular-nums">${(r.precioVentaSinIva || 0).toFixed(2)}</td>
                        <td className="px-2.5 py-2 text-right text-slate-600 dark:text-slate-300 tabular-nums">${(r.precioVentaConIva || 0).toFixed(2)}</td>
                        <td className="px-2.5 py-2 text-right text-emerald-700 dark:text-emerald-400 tabular-nums">${(r.utilidadUsd || 0).toFixed(2)}</td>
                        <td className="px-2.5 py-2 text-right text-slate-600 dark:text-slate-300 tabular-nums">{(r.margenRealPorcentaje || 0).toFixed(2)}%</td>
                        <td className="px-2.5 py-2 text-right text-slate-600 dark:text-slate-300 tabular-nums">{(r.recargoCostoPorcentaje || 0).toFixed(2)}%</td>
                        <td className="px-2.5 py-2 text-right sticky right-0 bg-[#0f172a] z-10">
                          <div className="flex items-center justify-end gap-2">
                            {editing === r.id ? (
                              <>
                                <button onClick={(e) => { e.stopPropagation(); handleGuardar(e); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20" title="Guardar">
                                  <Save className="w-4 h-4" />
                                </button>
                                <button onClick={handleCancelar} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-700 hover:text-slate-200" title="Cancelar">
                                  <X className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => handleEditar(r)} className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-400 bg-blue-500/10 hover:bg-blue-500/20" title="Editar">
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button onClick={() => { setSeriesModal({ open: true, repuesto: r }); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20" title="Agregar series / IMEI">
                                    <Barcode className="w-4 h-4" />
                                  </button>
                                <button onClick={() => handleEliminar(r.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-red-400 bg-red-500/10 hover:bg-red-500/20" title="Eliminar">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="11" className="px-2.5 py-4 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <Box className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium text-foreground">No se encontraron repuestos</p>
                        {search ? (
                          <button onClick={() => setSearch('')} className="text-xs text-primary underline hover:text-primary/90">Limpiar busqueda</button>
                        ) : (
                          <p className="text-xs text-muted-foreground">Comienza agregando tu primer repuesto</p>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          isOpen={openForm || editing !== null}
          onClose={() => { setOpenForm(false); setEditing(null); setNombreExistente(false); setCodigoDetectado(''); setForm({ nombre: '', codigo: '', sku: '', stock: '', precioUnitario: '', descripcion: '', proveedor: '', numeroFactura: '', requiereSerie: false, costoUltimaCompra: '', costoPromedio: '', precioVentaSinIva: '', precioVentaConIva: '', margenRealPorcentaje: '25', recargoCostoPorcentaje: '' }); setCalculo({ precioSinIva: '0.00', precioConIva: '0.00', utilidadUsd: '0.00', recargoCostoPct: '0.00' }); }}
          title={editing ? 'Editar Repuesto' : 'Nuevo Repuesto'}
          description={editing ? 'Modifica los datos del repuesto seleccionado' : 'Agrega un nuevo producto al inventario'}
          className="relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full blur-3xl -mt-10 -mr-10" />
          <form onSubmit={editing ? handleGuardar : handleCrear} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-blue-600 dark:text-blue-400">Nombre *</Label>
                <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required className="border-blue-50 focus:ring-blue-500 focus:border-blue-500" />
                {nombreExistente && (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">Ya existe un repuesto con este nombre. Se actualizara el stock y se promedira el precio.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Codigo <span className="text-xs text-muted-foreground">(automatico)</span></Label>
                <Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} disabled={!editing} className="border-slate-50 focus:ring-slate-500 focus:border-slate-500 bg-muted/50" />
                {nombreExistente && codigoDetectado && (
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Codigo detectado: {codigoDetectado}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="border-slate-50 focus:ring-slate-500 focus:border-slate-500" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Stock *</Label>
                <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required className="border-emerald-50 focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-amber-600 dark:text-amber-400">Precio Unitario *</Label>
                <Input type="number" step="0.01" value={form.precioUnitario} onChange={(e) => setForm({ ...form, precioUnitario: e.target.value })} required className="border-amber-50 focus:ring-amber-500 focus:border-amber-500" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label className="text-xs font-semibold text-violet-600 dark:text-violet-400">Descripcion</Label>
                <Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="border-violet-50 focus:ring-violet-500 focus:border-violet-500" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-violet-600 dark:text-violet-400">Proveedor</Label>
                <Input value={form.proveedor} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} className="border-violet-50 focus:ring-violet-500 focus:border-violet-500" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-violet-600 dark:text-violet-400">N° Factura</Label>
                <Input value={form.numeroFactura} onChange={(e) => setForm({ ...form, numeroFactura: e.target.value })} className="border-violet-50 focus:ring-violet-500 focus:border-violet-500" />
              </div>
              <div className="md:col-span-2 flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-3">
                <input
                  id="requiereSerie"
                  type="checkbox"
                  checked={form.requiereSerie}
                  onChange={(e) => setForm({ ...form, requiereSerie: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-100 dark:bg-slate-800 text-emerald-500 focus:ring-emerald-500"
                />
                <label htmlFor="requiereSerie" className="text-sm font-medium text-slate-900 dark:text-white">
                  Requiere número de serie
                </label>
                <span className="text-xs text-slate-500">
                  Marca si este repuesto debe asignar número de serie al aprobar una proforma.
                </span>
              </div>
              <div className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Ficha Financiera ERP</h3>
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400">Costo Última Compra</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">{form.costoUltimaCompra || '0.00'}</span>
                        <span className="text-[10px] text-slate-500">4 dec: {form.costoUltimaCompra || '0.0000'}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400">Costo Actual / Promedio</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-emerald-300 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/30">{form.costoPromedio || '0.00'}</span>
                        <span className="text-[10px] text-slate-500">4 dec: {form.costoPromedio || '0.0000'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-400">Margen Real % (Sobre Venta)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={form.margenRealPorcentaje}
                        onChange={(e) => handleCambiarMargen(e.target.value)}
                        className="w-full text-xs bg-slate-100 dark:bg-slate-800 border border-blue-500/30 rounded px-2 py-1 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400">Recargo / Markup % (Costo)</Label>
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">{calculo.recargoCostoPct}%</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-purple-400">Precio Venta (Sin IVA)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={form.precioVentaSinIva}
                        onChange={(e) => handleCambiarPrecioSinIva(e.target.value)}
                        className="w-full text-xs bg-slate-100 dark:bg-slate-800 border border-purple-500/30 rounded px-2 py-1 focus:ring-purple-500 focus:border-purple-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">P.V.P. Final (Inc. IVA 15%)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={form.precioVentaConIva}
                        onChange={(e) => handleCambiarPrecioConIva(e.target.value)}
                        className="w-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 rounded px-2 py-1 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Utilidad Neta por Unidad</span>
                      <span className={`text-xs font-mono font-bold ${parseNumero(form.costoPromedio || form.precioUnitario) > 0 ? 'text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>+${calculo.utilidadUsd}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${obtenerColorMargen(parseNumero(form.margenRealPorcentaje))}`}>
                        {obtenerEtiquetaMargen(parseNumero(form.margenRealPorcentaje))}: {form.margenRealPorcentaje || '25'}%
                      </span>
                      <RefreshCw className="w-3 h-3 text-slate-500" title="Recalcular" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
              <button type="button" onClick={handleCancelar} className="btn-secondary">Cancelar</button>
              <button type="submit" className="btn-primary">
                {editing ? 'Guardar Cambios' : 'Agregar Repuesto'}
              </button>
            </div>
          </form>
        </Modal>
        <Modal
          isOpen={seriesModal.open}
          onClose={() => { setSeriesModal({ open: false, repuesto: null }); setSeriesList([]); setSeriesInput(''); }}
          title={`Agregar Series / IMEI — ${seriesModal.repuesto?.nombre || ''}`}
          description="Ingresa uno por uno los números de serie o IMEI. Cada uno quedará disponible para asignar al aprobar una proforma."
          className="relative overflow-hidden"
        >
          <div className="space-y-4">
            <div className="relative">
              <Barcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                value={seriesInput}
                onChange={(e) => setSeriesInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAgregarSerieALista(); }}
                placeholder="Número de serie / IMEI y presiona Enter"
                className="w-full pl-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
              <button type="button" onClick={handleAgregarSerieALista} disabled={!seriesInput.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50">Agregar</button>
            </div>
            {seriesList.length > 0 && (
              <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-950/40">
                <ul className="divide-y divide-slate-800">
                  {seriesList.map((s, i) => (
                    <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                      <span className="font-mono text-slate-900 dark:text-white">{s}</span>
                      <button type="button" onClick={() => handleQuitarSerie(i)} className="text-rose-700 dark:text-rose-400 hover:text-red-300" title="Quitar">×</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
              <button type="button" onClick={() => { setSeriesModal({ open: false, repuesto: null }); setSeriesList([]); setSeriesInput(''); }} className="btn-secondary">Cancelar</button>
              <button type="button" onClick={handleGuardarSeries} disabled={seriesSaving || seriesList.length === 0} className={seriesSaving ? 'btn-secondary opacity-50' : 'btn-primary'}>
                {seriesSaving ? 'Guardando...' : `Guardar ${seriesList.length} serie(s)`}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}
