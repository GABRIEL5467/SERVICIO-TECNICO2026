import { useState, useEffect } from 'react';
import { repuestosAPI } from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Input, Label, Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { Box, Plus, Search, AlertCircle, Trash2, Edit3, Save, X } from 'lucide-react';

const LOW_STOCK_THRESHOLD = 5;

export default function Repuestos() {
  const [repuestos, setRepuestos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nombre: '', codigo: '', stock: '', precioUnitario: '', descripcion: '' });
  const [search, setSearch] = useState('');
  const [openForm, setOpenForm] = useState(false);
  const { addToast } = useToast();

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
        nombre: form.nombre, codigo: form.codigo,
        stock: parseInt(form.stock) || 0,
        precioUnitario: parseFloat(form.precioUnitario) || 0,
        descripcion: form.descripcion,
      });
      setForm({ nombre: '', codigo: '', stock: '', precioUnitario: '', descripcion: '' });
      setOpenForm(false);
      cargarRepuestos();
      addToast({ title: 'Repuesto agregado', description: 'El repuesto se ha agregado al inventario', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleEditar = (repuesto) => {
    setEditing(repuesto.id);
    setForm({ nombre: repuesto.nombre, codigo: repuesto.codigo || '', stock: String(repuesto.stock), precioUnitario: String(repuesto.precioUnitario), descripcion: repuesto.descripcion || '' });
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    try {
      await repuestosAPI.actualizar(editing, {
        nombre: form.nombre, codigo: form.codigo,
        stock: parseInt(form.stock) || 0,
        precioUnitario: parseFloat(form.precioUnitario) || 0,
        descripcion: form.descripcion,
      });
      setEditing(null);
      setForm({ nombre: '', codigo: '', stock: '', precioUnitario: '', descripcion: '' });
      cargarRepuestos();
      addToast({ title: 'Repuesto actualizado', description: 'Los cambios se han guardado correctamente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleCancelar = () => {
    setOpenForm(false);
    setEditing(null);
    setForm({ nombre: '', codigo: '', stock: '', precioUnitario: '', descripcion: '' });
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
      <div className="container mx-auto px-4 pt-16 pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <Box className="w-5 h-5 text-white" />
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

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-5 mb-8">
          <Card className="relative overflow-hidden p-5 bg-blue-600 dark:bg-blue-700 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-white/90">Total Productos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{repuestos.length}</div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden p-5 bg-emerald-500 dark:bg-emerald-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-white/90">Stock Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{totalStock}</div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden p-5 bg-amber-500 dark:bg-amber-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-white/90">Valor Inventario</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">${totalValue.toLocaleString('es-CO')}</div>
            </CardContent>
          </Card>
          <Card className="relative overflow-hidden p-5 bg-rose-500 dark:bg-rose-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className={`text-xs font-semibold uppercase tracking-wider text-white/90`}>
                Bajo Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {lowStockCount}
              </div>
            </CardContent>
          </Card>
        </div>

        {lowStockCount > 0 && (
          <div className="mb-8 rounded-lg border border-red-500/40 bg-red-950/40 p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-300" />
            <div>
              <p className="text-sm font-medium text-red-300">{lowStockCount} producto(s) con stock bajo o igual a {LOW_STOCK_THRESHOLD}</p>
              <p className="text-xs text-red-200/80">Revisa y reabastece el inventario</p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-l-4 border-l-emerald-500 border-input bg-[#0f172a] dark:bg-[#090d16] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#111827] border-b border-slate-700/80">
                <tr>
                  <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-slate-400">Producto</th>
                  <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-center text-slate-400">Codigo</th>
                  <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-right text-slate-400">Precio Unit.</th>
                  <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-right text-slate-400">Valor Total</th>
                  <th className="px-6 py-4 font-medium text-xs uppercase tracking-wider text-right text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filtered.length > 0 ? (
                  filtered.map((r) => {
                    const isLow = (r.stock || 0) <= LOW_STOCK_THRESHOLD;
                    return (
                      <tr key={r.id} className={`hover:bg-slate-800/30 transition-colors group ${isLow ? 'border-l-2 border-l-red-500 bg-red-950/10' : 'border-b border-slate-800/50'}`}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400">
                              <Box className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-200">{r.nombre}</p>
                              <p className="text-xs text-slate-500">#{r.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="font-mono text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md">{r.codigo || '-'}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            isLow ? 'bg-red-500/20 border-red-500/50 text-red-300' : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isLow ? 'bg-red-500' : 'bg-emerald-500'}`} />
                            {r.stock}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-slate-300 tabular-nums">${(r.precioUnitario || 0).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right font-medium text-slate-200 tabular-nums">${(((r.precioUnitario || 0) * (r.stock || 0))).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {editing === r.id ? (
                              <>
                                <button onClick={(e) => { e.stopPropagation(); handleGuardar(e); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20" title="Guardar">
                                  <Save className="w-4 h-4" />
                                </button>
                                <button onClick={handleCancelar} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 bg-slate-800 hover:bg-slate-700 hover:text-slate-200" title="Cancelar">
                                  <X className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => handleEditar(r)} className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-400 bg-blue-500/10 hover:bg-blue-500/20" title="Editar">
                                  <Edit3 className="w-4 h-4" />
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
                    <td colSpan="6" className="px-6 py-12 text-center">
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
          onClose={() => { setOpenForm(false); setEditing(null); }}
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
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Codigo</Label>
                <Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} className="border-slate-50 focus:ring-slate-500 focus:border-slate-500" />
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
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
              <button type="button" onClick={handleCancelar} className="btn-secondary">Cancelar</button>
              <button type="submit" className="btn-primary">
                {editing ? 'Guardar Cambios' : 'Agregar Repuesto'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}
