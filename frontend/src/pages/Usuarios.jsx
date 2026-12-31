import { useState, useEffect } from 'react';
import { usuariosAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import {
  Card, CardContent, Badge, Button, Input, Label, Select, Modal,
  TableContainer, Table, Thead, Tbody, Tr, Th, Td,
} from '../components/ui';
import { User, Plus, Edit3, Shield, CheckCircle, Lock, X } from 'lucide-react';

const rolLabels = {
  ROLE_ADMIN: 'Administrador',
  ROLE_RECEPCION: 'Recepción / Cajero',
  ROLE_TECNICO: 'Técnico',
  ROLE_CONTADOR: 'Contador',
};

const rolOptions = [
  { value: 'ROLE_ADMIN', label: 'Administrador' },
  { value: 'ROLE_RECEPCION', label: 'Recepción / Cajero' },
  { value: 'ROLE_TECNICO', label: 'Técnico' },
  { value: 'ROLE_CONTADOR', label: 'Contador' },
];

const rolBadgeClass = {
  ROLE_ADMIN: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  ROLE_TECNICO: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
  ROLE_RECEPCION: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  ROLE_CONTADOR: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900',
};

const rolDescripcion = {
  ROLE_ADMIN: 'Acceso total al sistema: gestiona usuarios, configuración, cierres de caja y todos los módulos.',
  ROLE_TECNICO: 'Acceso a órdenes de servicio, diagnósticos, proformas y consulta de inventario. No administra usuarios ni cierres de caja.',
  ROLE_RECEPCION: 'Gestión de recepción, clientes, órdenes de servicio y caja. Sin acceso a configuración ni usuarios.',
  ROLE_CONTADOR: 'Acceso a reportes financieros, facturación y contabilidad. Solo lectura en otros módulos.',
};

const usernameOf = (u) => (u.email ? u.email.split('@')[0] : (u.nombre || '').toLowerCase().replace(/\s+/g, ''));

export default function Usuarios() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [expandedRole, setExpandedRole] = useState(null);

  const [formData, setFormData] = useState({
    nombre: '', email: '', password: '', rol: 'ROLE_RECEPCION', activo: true,
  });

  useEffect(() => { cargarUsuarios(); }, []);

  const cargarUsuarios = async () => {
    try {
      const response = await usuariosAPI.listar();
      setUsuarios(response.data || []);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.status || 'Error desconocido';
      addToast({ title: 'Error', description: `No se pudieron cargar los usuarios (${msg})`, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => setFormData({ nombre: '', email: '', password: '', rol: 'ROLE_RECEPCION', activo: true });

  const handleCrear = async (e) => {
    e.preventDefault();
    setSaving(true); setError(null);
    try {
      await usuariosAPI.crear({ ...formData, activo: formData.activo === true });
      setOpenCreate(false); resetForm();
      await cargarUsuarios();
      addToast({ title: 'Usuario creado', description: 'El usuario se ha registrado exitosamente', variant: 'success' });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo crear el usuario');
    } finally {
      setSaving(false);
    }
  };

  const handleEditar = async (id) => {
    const u = usuarios.find((x) => x.id === id);
    if (!u) return;
    setFormData({ nombre: u.nombre || '', email: u.email || '', password: '', rol: u.rol || 'ROLE_RECEPCION', activo: u.activo !== false });
    setError(null);
    setOpenEdit(id);
  };

  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    setSaving(true); setError(null);
    try {
      await usuariosAPI.actualizar(openEdit, { ...formData, activo: formData.activo === true });
      setOpenEdit(null); resetForm();
      await cargarUsuarios();
      addToast({ title: 'Usuario actualizado', description: 'Los cambios se han guardado', variant: 'success' });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo actualizar el usuario');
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

  const handleResetPassword = async (id) => {
    try {
      await usuariosAPI.actualizar(id, { password: 'Temporal123!' });
      addToast({ title: 'Contraseña restablecida', description: 'Se asignó una contraseña temporal', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: 'No se pudo restablecer la contraseña', variant: 'destructive' });
    }
  };

  const esUsuarioActual = (id) => user && user.id === id;

  const total = usuarios.length;
  const activos = usuarios.filter((u) => u.activo).length;

  const renderModal = (isEdit) => (
    <Modal isOpen={isEdit ? openEdit !== null : openCreate} onClose={() => { isEdit ? setOpenEdit(null) : setOpenCreate(false); setError(null); }} title={isEdit ? 'Editar usuario' : 'Nuevo usuario'} size="md">
      <form onSubmit={isEdit ? handleGuardarEdicion : handleCrear} className="space-y-5">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <div className="space-y-2">
          <Label>Nombre de usuario</Label>
          {isEdit ? (
            <>
              <Input type="text" value={usernameOf(usuarios.find((x) => x.id === openEdit) || {})} disabled className="bg-slate-100 text-slate-500 dark:bg-slate-800" />
              <p className="text-xs text-slate-500 dark:text-slate-400">El nombre de usuario no se puede modificar.</p>
            </>
          ) : (
            <Input type="text" value={formData.email.split('@')[0]} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value + '@taller.local' }))} placeholder="username" />
          )}
        </div>
        <div className="space-y-2">
          <Label>Nombres y apellidos *</Label>
          <Input type="text" value={formData.nombre} onChange={(e) => setFormData((p) => ({ ...p, nombre: e.target.value }))} placeholder="Juan Perez" required />
        </div>
        <div className="space-y-2">
          <Label>Correo electrónico</Label>
          <Input type="email" value={formData.email} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))} placeholder="usuario@empresa.com" required />
        </div>
        <div className="space-y-2">
          <Label>Rol *</Label>
          <Select value={formData.rol} onChange={(e) => setFormData((p) => ({ ...p, rol: e.target.value }))}>
            {rolOptions.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <p className="text-xs text-slate-500 dark:text-slate-400">{rolDescripcion[formData.rol]}</p>
        </div>
        {!isEdit && (
          <div className="space-y-2">
            <Label>Contraseña *</Label>
            <Input type="password" value={formData.password} onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))} placeholder="••••••••" required />
          </div>
        )}
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={formData.activo} onChange={(e) => setFormData((p) => ({ ...p, activo: e.target.checked }))} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            Usuario activo (puede iniciar sesión)
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">Al desactivarlo se cerrarán sus sesiones abiertas.</p>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" onClick={() => { isEdit ? setOpenEdit(null) : setOpenCreate(false); setError(null); }} className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700">
            Cancelar
          </Button>
          <Button type="submit" disabled={saving} className="bg-emerald-700 hover:bg-emerald-600 text-white">
            ✓ Guardar cambios
          </Button>
        </div>
      </form>
    </Modal>
  );

  return (
    <div className="space-y-6 pt-3 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-900 dark:text-white">Usuarios y roles</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Cuentas de acceso al sistema y rol asignado. Cada rol habilita un conjunto de módulos y acciones; el servidor rechaza cualquier operación no permitida.</p>
        </div>
        <Button onClick={() => { resetForm(); setOpenCreate(true); }} className="bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuevo usuario
        </Button>
      </div>

      <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 mb-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 dark:text-white">Roles del sistema</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cada usuario tiene un rol que determina los módulos y las acciones a los que puede acceder. Los permisos se validan en el servidor.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'ROLE_ADMIN', label: 'Administrador', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300', count: 24, desc: 'Acceso total: servicio técnico, ventas, compras, inventario, contabilidad, IA, respaldo y gestión de usuarios.', perms: ['Ver tablero', 'Gestionar usuarios', 'Configuración del sistema', 'Cierres de caja', 'Auditoría contable', 'Respaldos'] },
            { key: 'ROLE_TECNICO', label: 'Técnico', badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300', count: 10, desc: 'Gestión de órdenes de servicio, diagnósticos técnicos, proformas, garantías RMA y consulta de repuestos. No factura ni administra caja.', perms: ['Crear y editar órdenes', 'Diagnósticos técnicos', 'Proformas', 'Garantías RMA', 'Consulta de repuestos', 'Kardex (lectura)'] },
            { key: 'ROLE_RECEPCION', label: 'Recepción / Cajero', badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300', count: 14, desc: 'Recepción de equipos, facturación POS, cobros y abonos, corte de caja diario, gastos operativos y clientes. No administra usuarios ni limpia datos.', perms: ['Recepción de equipos', 'Emitir facturas POS', 'Registrar abonos', 'Corte de caja diario', 'Gastos operativos', 'Gestión de clientes'] },
          ].map((r) => (
            <div key={r.key} className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="flex items-center justify-between mb-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${r.badge}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                  {r.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{r.count} permisos</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">{r.desc}</p>
              <button onClick={() => setExpandedRole(expandedRole === r.key ? null : r.key)} className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline">
                {expandedRole === r.key ? '▲ Ocultar permisos' : '▼ Ver permisos'}
              </button>
              {expandedRole === r.key && (
                <ul className="mt-2 max-h-44 overflow-y-auto space-y-1 text-xs text-slate-600 dark:text-slate-300 pr-1">
                  {r.perms.map((p) => (<li key={p} className="flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-slate-400"></span>{p}</li>))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-900 dark:text-white">Cuentas de usuario</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{total} usuarios · {activos} activos</p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
            </div>
          ) : usuarios.length === 0 ? (
            <div className="m-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-10 text-center">
              <Shield className="w-16 h-16 text-slate-600 dark:text-slate-400 mx-auto mb-4" />
              <h3 className="text-sm font-medium text-slate-900 dark:text-slate-900 dark:text-white">No hay usuarios registrados</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Crea el primer usuario para comenzar.</p>
            </div>
          ) : (
            <TableContainer>
              <Table>
                <Thead>
                  <Tr className="bg-slate-50 dark:bg-slate-800/50">
                    <Th className="text-slate-500 dark:text-slate-400">USUARIO</Th>
                    <Th className="text-slate-500 dark:text-slate-400">CORREO ELECTRÓNICO</Th>
                    <Th className="text-slate-500 dark:text-slate-400">ROL</Th>
                    <Th className="text-slate-500 dark:text-slate-400">ESTADO</Th>
                    <Th className="text-slate-500 dark:text-slate-400">ÚLTIMO INGRESO</Th>
                    <Th className="text-right text-slate-500 dark:text-slate-400">ACCIONES</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {usuarios.map((u) => (
                    <Tr key={u.id} className="border-b border-slate-100 dark:border-slate-800">
                      <Td>
                        <div className="font-bold text-slate-900 dark:text-slate-900 dark:text-white">{u.nombre}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">@{usernameOf(u)}{esUsuarioActual(u.id) ? ' · Su cuenta' : ''}</div>
                      </Td>
                      <Td className="text-slate-600 dark:text-slate-300">{u.email || '—'}</Td>
                      <Td>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${rolBadgeClass[u.rol] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {rolLabels[u.rol] || u.rol}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${u.activo ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300'}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                      </Td>
                      <Td className="text-slate-600 dark:text-slate-300">Nunca</Td>
                      <Td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => handleEditar(u.id)} className="p-2 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-900 dark:text-white transition-colors" title="Editar usuario">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleResetPassword(u.id)} className="p-2 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-900 dark:text-white transition-colors" title="Restablecer contraseña temporal">
                            <Lock className="w-4 h-4" />
                          </button>
                          {!esUsuarioActual(u.id) && (
                            <button onClick={() => handleCambiarEstado(u.id, !u.activo)} className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                              {u.activo ? 'Desactivar' : 'Activar'}
                            </button>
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

      {renderModal(false)}
      {renderModal(true)}
    </div>
  );
}
