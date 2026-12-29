import { useState, useEffect } from 'react';
import { usuariosAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
  Badge, Button, Input, Label, Select, Modal,
  TableContainer, Table, Thead, Tbody, Tr, Th, Td,
} from '../components/ui';
import {
  User, Plus, Trash2, Edit3, Shield, AlertCircle, CheckCircle, ChevronDown, Eye,
} from 'lucide-react';

const rolLabels = {
  ROLE_ADMIN: 'Administrador',
  ROLE_RECEPCION: 'Recepcion',
  ROLE_TECNICO: 'Tecnico',
};

const rolOptions = [
  { value: 'ROLE_ADMIN', label: 'Administrador' },
  { value: 'ROLE_RECEPCION', label: 'Recepcion' },
  { value: 'ROLE_TECNICO', label: 'Tecnico' },
];

const rolBadgeVariant = {
  ROLE_ADMIN: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  ROLE_RECEPCION: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
  ROLE_TECNICO: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
};

const rolAccent = {
  ROLE_ADMIN: 'border-l-blue-400',
  ROLE_RECEPCION: 'border-l-indigo-400',
  ROLE_TECNICO: 'border-l-emerald-400',
};

export default function Usuarios() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState({
    nombre: '', email: '', password: '', rol: 'ROLE_RECEPCION', activo: true,
  });

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarUsuarios = async () => {
    try {
      const response = await usuariosAPI.listar();
      setUsuarios(response.data || []);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.status || 'Error desconocido';
      console.error('Error cargando usuarios:', err);
      addToast({ title: 'Error', description: `No se pudieron cargar los usuarios (${msg})`, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usuariosAPI.crear({ ...formData, activo: formData.activo === true });
      setOpenCreate(false);
      setFormData({ nombre: '', email: '', password: '', rol: 'ROLE_RECEPCION', activo: true });
      await cargarUsuarios();
      addToast({ title: 'Usuario creado', description: 'El usuario se ha registrado exitosamente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || 'No se pudo crear el usuario', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEditar = async (id) => {
    const u = usuarios.find((x) => x.id === id);
    if (!u) return;
    setFormData({
      nombre: u.nombre || '',
      email: u.email || '',
      password: '',
      rol: u.rol || 'ROLE_RECEPCION',
      activo: u.activo !== false,
    });
    setOpenEdit(id);
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usuariosAPI.actualizar(openEdit, { ...formData, activo: formData.activo === true });
      setOpenEdit(null);
      await cargarUsuarios();
      addToast({ title: 'Usuario actualizado', description: 'Los cambios se han guardado', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || 'No se pudo actualizar el usuario', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleCambiarEstado = async (id, activo) => {
    try {
      await usuariosAPI.cambiarEstado(id, activo);
      await cargarUsuarios();
      addToast({ title: 'Estado actualizado', description: activo ? 'Usuario activado' : 'Usuario inactivado', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: 'No se pudo cambiar el estado del usuario', variant: 'destructive' });
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm('¿Estas seguro de eliminar este usuario?')) return;
    setDeletingId(id);
    try {
      await usuariosAPI.eliminar(id);
      await cargarUsuarios();
      addToast({ title: 'Usuario eliminado', description: 'El usuario se ha eliminado', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: 'No se pudo eliminar el usuario', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  const esUsuarioActual = (id) => user && user.id === id;

  return (
    <div className="space-y-6 pt-3 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold">Gestion de Usuarios</CardTitle>
              <CardDescription>Solo administradores pueden crear y gestionar usuarios</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center justify-between">
                <Button
                  onClick={() => {
                    setFormData({ nombre: '', email: '', password: '', rol: 'ROLE_RECEPCION', activo: true });
                    setOpenCreate(true);
                  }}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Nuevo Usuario
                </Button>
              </div>
              {loading ? (
                <div className="mt-4 flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : usuarios.length === 0 ? (
                <div className="mt-8 rounded-xl border border-dashed border-input bg-primary/10 p-10 text-center">
                  <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-sm font-medium text-foreground">No hay usuarios registrados</h3>
                  <p className="text-muted-foreground text-sm">Crea el primer usuario para comenzar.</p>
                </div>
              ) : (
                <TableContainer className="border-l-4 border-l-slate-400">
                  <Table>
                    <Thead>
                      <Tr className="bg-[#1e293b] border-b border-[#334155]">
                        <Th className="text-[#94a3b8]">Nombre</Th>
                        <Th className="text-[#94a3b8]">Email</Th>
                        <Th className="text-center text-[#94a3b8]">Rol</Th>
                        <Th className="text-center text-[#94a3b8]">Estado</Th>
                        <Th className="text-right text-[#94a3b8]">Acciones</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {usuarios.map((u) => (
                        <Tr key={u.id} className={`border-l-4 ${rolAccent[u.rol] || 'border-l-slate-300'}`}>
                          <Td>{u.nombre}</Td>
                          <Td className="text-muted-foreground">{u.email}</Td>
                          <Td className="text-center">
                            <Badge variant="outline" className={rolBadgeVariant[u.rol] || 'bg-muted text-muted-foreground'}>
                              {rolLabels[u.rol] || u.rol}
                            </Badge>
                          </Td>
                          <Td className="text-center">
                            <Badge variant={u.activo ? 'default' : 'secondary'} className={u.activo ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-50 text-slate-700 border-slate-200'}>
                              {u.activo ? 'Activo' : 'Inactivo'}
                            </Badge>
                          </Td>
                          <Td className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {!esUsuarioActual(u.id) && (
                                <button
                                  onClick={() => handleCambiarEstado(u.id, !u.activo)}
                                  className="p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                  title={u.activo ? 'Inactivar usuario' : 'Activar usuario'}
                                >
                                  {u.activo ? <Eye className="w-4 h-4 opacity-50" /> : <CheckCircle className="w-4 h-4" />}
                                </button>
                              )}
                              {!esUsuarioActual(u.id) && (
                                <button
                                  onClick={() => handleEditar(u.id)}
                                  className="p-2 rounded-md text-primary hover:bg-primary/50 hover:text-primary transition-colors"
                                  title="Editar usuario"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              )}
                              {!esUsuarioActual(u.id) && (
                                <button
                                  onClick={() => handleEliminar(u.id)}
                                  disabled={deletingId === u.id}
                                  className="p-2 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive transition-colors"
                                  title="Eliminar usuario"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                              {esUsuarioActual(u.id) && (
                                <span className="text-xs text-muted-foreground">Tu cuenta</span>
                              )}
                            </div>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Nuevo Usuario"
        description="Registra un nuevo usuario en el sistema"
        size="md"
      >
        <form onSubmit={handleCrear} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nombre completo</Label>
              <Input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData((p) => ({ ...p, nombre: e.target.value }))}
                placeholder="Juan Perez"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Correo electronico</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="usuario@empresa.com"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Contrasena</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={formData.rol} onChange={(e) => setFormData((p) => ({ ...p, rol: e.target.value }))}>
              {rolOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Input
                type="checkbox"
                checked={formData.activo}
                onChange={(e) => setFormData((p) => ({ ...p, activo: e.target.checked }))}
                className="rounded border-input bg-background"
              />
              Usuario activo
            </Label>
          </div>
          <div className="flex justify-end pt-4">
            <Button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Guardando...' : 'Crear Usuario'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={openEdit !== null}
        onClose={() => setOpenEdit(null)}
        title="Editar Usuario"
        description="Modifica los datos del usuario seleccionado"
        size="md"
      >
        <form onSubmit={handleGuardarEdicion} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nombre completo</Label>
              <Input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData((p) => ({ ...p, nombre: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Correo electronico</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Contrasena (dejar vacio para no cambiar)</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
              placeholder="••••••••"
            />
          </div>
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={formData.rol} onChange={(e) => setFormData((p) => ({ ...p, rol: e.target.value }))}>
              {rolOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Input
                type="checkbox"
                checked={formData.activo}
                onChange={(e) => setFormData((p) => ({ ...p, activo: e.target.checked }))}
                className="rounded border-input bg-background"
              />
              Usuario activo
            </Label>
          </div>
          <div className="flex justify-end pt-4">
            <Button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
