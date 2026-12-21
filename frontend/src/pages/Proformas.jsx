import { useState, useEffect, useRef } from 'react';
import { ordenesAPI, proformasAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Input, Label, Select } from '../components/ui';
import { Truck, Plus, FileText, CheckCircle, Save, AlertCircle, Trash2, CreditCard, X } from 'lucide-react';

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
  const [form, setForm] = useState({ ordenId: '', descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '' });
  const [ivaPorcentaje, setIvaPorcentaje] = useState('15');
  const [validezDias, setValidezDias] = useState('30');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addToast } = useToast();
  const ordenProcesadaRef = useRef(null);

  const puedeCrear = user.rol === 'ADMIN' || user.rol === 'RECEPCION';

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

  useEffect(() => {
    if (!form.ordenId) {
      ordenProcesadaRef.current = null;
      return;
    }
    if (ordenProcesadaRef.current == form.ordenId) return;
    const orden = ordenes.find((o) => o.id == form.ordenId);
    if (!orden || !orden.repuestos || orden.repuestos.length === 0) {
      ordenProcesadaRef.current = form.ordenId;
      return;
    }
    const nuevosDetalles = orden.repuestos.map((r, i) => ({
      id: Date.now() + i,
      tipo: 'REPUESTO',
      descripcion: r.repuestoNombre || 'Repuesto',
      cantidad: r.cantidad,
      precioUnitario: r.precioUnitario,
      repuestoId: r.repuestoId,
    }));
    setDetalles((prev) => [...prev, ...nuevosDetalles]);
    ordenProcesadaRef.current = form.ordenId;
  }, [form.ordenId, ordenes]);

  const handleAgregarDetalle = () => {
    if (!form.descripcion || !form.precioUnitario || !form.cantidad) {
      addToast({ title: 'Campos incompletos', description: 'Completa descripcion, cantidad y precio', variant: 'destructive' });
      return;
    }
    const nuevoDetalle = {
      id: Date.now(),
      tipo: form.tipo,
      descripcion: form.descripcion,
      cantidad: parseInt(form.cantidad),
      precioUnitario: parseFloat(form.precioUnitario),
      repuestoId: form.tipo === 'REPUESTO' ? (form.repuestoId || null) : null,
    };
    setDetalles([...detalles, nuevoDetalle]);
    setForm({ ordenId: form.ordenId, descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '' });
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
        })),
      });
      setDetalles([]);
      setForm({ ordenId: '', descripcion: '', tipo: 'MANO_DE_OBRA', cantidad: '1', precioUnitario: '', repuestoId: '' });
      cargarDatos();
      if (response.data?.whatsappLink) {
        window.open(response.data.whatsappLink, '_blank');
      }
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleAprobar = async (id) => {
    if (!window.confirm('¿Estas seguro de aprobar esta proforma? Se descontara stock de repuestos.')) return;
    try {
      await proformasAPI.aprobar(id);
      cargarDatos();
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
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
      const response = await proformasAPI.pdfProforma(id);
      const blob = response.data;
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      addToast({ title: 'Error generando PDF', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const subtotal = detalles.reduce((sum, d) => sum + d.cantidad * d.precioUnitario, 0);
  const ivaMonto = subtotal * (parseFloat(ivaPorcentaje) / 100);
  const total = subtotal + ivaMonto;

  const estadoBadge = (estado) => {
    const c = estadoColors[estado] || estadoColors.BORRADOR;
    return `${c.bg} ${c.text} ${c.border}`;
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
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <Truck className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Proformas / Cotizaciones</h1>
            </div>
            <p className="text-sm text-muted-foreground">Crear y gestionar cotizaciones de servicio</p>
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
          <div className="relative overflow-hidden rounded-xl p-5 border-transparent bg-transparent bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Total Proformas</p>
            <p className="text-2xl font-bold text-white">{proformas.length}</p>
          </div>
          <div className="relative overflow-hidden rounded-xl p-5 border-transparent bg-transparent bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Aprobadas</p>
            <p className="text-2xl font-bold text-white">{proformas.filter((p) => p.estado === 'APROBADA').length}</p>
          </div>
          <div className="relative overflow-hidden rounded-xl p-5 border-transparent bg-transparent bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-white/90">Rechazadas</p>
            <p className="text-2xl font-bold text-white">{proformas.filter((p) => p.estado === 'RECHAZADA').length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <Card className="relative overflow-hidden border-l-4 border-l-primary">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mt-12 -mr-12" />
              <CardHeader className="bg-[#1e293b] border-b border-[#334155] rounded-t-xl">
                <CardTitle className="text-sm font-bold text-[#94a3b8] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#94a3b8]" /> Constructor de Proforma
                </CardTitle>
                <CardDescription className="text-[#94a3b8]/90">Agrega los detalles de la cotizacion</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 bg-background rounded-b-xl border-t-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="md:col-span-2 space-y-2">
                    <Label>Orden de Servicio</Label>
                    <Select value={form.ordenId} onChange={(e) => setForm({ ...form, ordenId: e.target.value })}>
                      <option value="">Seleccionar orden...</option>
                      {ordenes.map((o) => <option key={o.id} value={o.id}>#{o.id} - {o.cliente}</option>)}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                      <option value="MANO_DE_OBRA">Mano de Obra</option>
                      <option value="REPUESTO">Repuesto</option>
                    </Select>
                  </div>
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
                    <Label>Precio Unitario</Label>
                    <Input type="number" step="0.01" value={form.precioUnitario} onChange={(e) => setForm({ ...form, precioUnitario: e.target.value })} />
                  </div>
                  {form.tipo === 'REPUESTO' && (
                    <div className="md:col-span-2 space-y-2">
                      <Label>Repuesto (inventario)</Label>
                      <div className="relative">
                        <Input value={form.repuestoId} onChange={(e) => setForm({ ...form, repuestoId: e.target.value })} placeholder="ID del repuesto" />
                        {form.repuestoId && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, repuestoId: '' })}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-destructive transition-colors"
                            title="Limpiar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Button onClick={handleAgregarDetalle} className="w-auto">
                  <Plus className="w-4 h-4" />
                  Agregar Detalle
                </Button>

                <div className="mt-6">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Detalles de la Proforma</h3>
                  <div className="overflow-hidden rounded-xl border border-input bg-card">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Tipo</th>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Descripcion</th>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-center">Cant.</th>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-right">Precio</th>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-right">Subtotal</th>
                          <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-center">Accion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {detalles.map((d) => (
                          <tr key={d.id} className="hover:bg-muted/50 transition-colors">
                            <td className="px-4 py-3 text-foreground text-sm">{tipoLabels[d.tipo]}</td>
                            <td className="px-4 py-3 text-foreground text-sm">{d.descripcion}</td>
                            <td className="px-4 py-3 text-center text-foreground text-sm">{d.cantidad}</td>
                            <td className="px-4 py-3 text-right text-foreground text-sm">${d.precioUnitario.toFixed(2)}</td>
                            <td className="px-4 py-3 text-right font-medium text-foreground text-sm">${(d.cantidad * d.precioUnitario).toFixed(2)}</td>
                            <td className="px-4 py-3 text-center">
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
                    <Button onClick={handleCrearProforma} className="w-auto mt-6 shadow-lg bg-primary hover:bg-primary/90">
                      <Save className="w-4 h-4" />
                      Crear Proforma
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-full blur-3xl -mt-10 -mr-10" />
              <CardHeader>
                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" /> Proformas
                </CardTitle>
                <CardDescription className="text-muted-foreground">Listado de cotizaciones</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 p-0">
                <div className="space-y-3">
                  {proformas.map((p) => (
                    <div key={p.id} className={`p-4 rounded-xl border border-l-4 ${estadoAccent[p.estado] || 'border-l-slate-300'} border-input bg-card hover:bg-muted/50 transition-all`}>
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
                          Ver PDF
                        </button>
                        {puedeCrear && p.estado !== 'APROBADA' && (
                          <button onClick={() => handleEliminarProforma(p.id)} className="flex-1 px-3 py-2 text-xs text-destructive border border-destructive/20 rounded-xl hover:bg-destructive/5 transition-colors">
                            Eliminar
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
                                  Aprobar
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
                    <div className="text-center py-10">
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <p className="text-sm text-muted-foreground font-medium">No hay proformas registradas</p>
                      <p className="text-xs text-muted-foreground/80">Crea tu primera cotizacion</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
