import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import {
  UserPlus,
  CreditCard,
  FileText,
  Mail,
  Phone,
  Users,
  Pencil,
  MessageCircle,
} from 'lucide-react';

const esConsumidorFinalCliente = (c) => c.esConsumidorFinal || c.numeroIdentificacion === '9999999999999';

const iniciales = (nombre) => {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'CN';
  return partes.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
};

const tipoIdentificacionDe = (numero) => {
  const n = String(numero || '');
  if (n === '9999999999999') return '07';
  if (n.length === 13) return '04';
  if (n.length === 10) return '05';
  return '07';
};

const waUrl = (telefono) => {
  const digits = String(telefono || '').replace(/\D/g, '');
  if (!digits) return null;
  const national = digits.length === 10 ? `593${digits.replace(/^0+/, '')}` : digits;
  return `https://wa.me/${national}`;
};

export default function ClientesPage() {
  const { addToast } = useToast();
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [original, setOriginal] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({ identificacion: '', nombre: '', telefono: '', email: '', direccion: '' });

  useEffect(() => {
    cargar();
  }, [query]);

  const cargar = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clientes', { params: { q: query || undefined } });
      setClientes(res.data || []);
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudieron cargar los clientes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const abrirNuevo = () => {
    setEditId(null);
    setOriginal(null);
    setForm({ identificacion: '', nombre: '', telefono: '', email: '', direccion: '' });
    setMostrarModal(true);
  };

  const abrirEditar = (c) => {
    setEditId(c.id);
    setOriginal(c);
    setForm({
      identificacion: c.identificacion || c.numeroIdentificacion || '',
      nombre: c.nombre || '',
      telefono: c.telefono || '',
      email: c.email || '',
      direccion: c.direccion || '',
    });
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    if (guardando) return;
    setMostrarModal(false);
    setEditId(null);
    setOriginal(null);
  };

  const guardar = async () => {
    const identificacion = form.identificacion.trim();
    const nombre = form.nombre.trim();
    if (!identificacion || !nombre) {
      addToast({ title: 'Faltan datos', description: 'Ingresa la identificación y el nombre del cliente', variant: 'destructive' });
      return;
    }

    setGuardando(true);
    try {
      const base = editId && original ? { ...original } : {};
      const payload = {
        ...base,
        tipoIdentificacion: tipoIdentificacionDe(identificacion),
        numeroIdentificacion: identificacion,
        nombre,
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        direccion: form.direccion.trim(),
        esConsumidorFinal: identificacion === '9999999999999',
        creditoDisponible: base.creditoDisponible ?? 0,
      };

      if (editId) {
        await api.put(`/clientes/${editId}`, payload);
        addToast({ title: 'Cliente actualizado', description: 'Los datos se guardaron correctamente', variant: 'success' });
      } else {
        await api.post('/clientes', payload);
        addToast({ title: 'Cliente creado', description: 'El cliente se registró correctamente', variant: 'success' });
      }

      setMostrarModal(false);
      setEditId(null);
      setOriginal(null);
      cargar();
    } catch (e) {
      const msg = typeof e.response?.data === 'string' ? e.response.data : 'No se pudo guardar el cliente';
      addToast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setGuardando(false);
    }
  };

  const verHistorial360 = async (id) => {
    try {
      const res = await api.get(`/clientes/${id}/historial-360`);
      const data = res.data || {};
      const cantFacturas = Array.isArray(data.facturas) ? data.facturas.length : (data.totalFacturas ?? data.cantidadFacturas ?? 0);
      const cantOrdenes = Array.isArray(data.ordenes) ? data.ordenes.length : (data.totalOrdenes ?? data.cantidadOrdenes ?? 0);
      const totalComprado = Number(
        data.totalGastado ??
        data.totalComprado ??
        data.total ??
        (Array.isArray(data.facturas) ? data.facturas.reduce((acc, f) => acc + Number(f?.total || 0), 0) : 0)
      ).toFixed(2);

      addToast({
        title: 'Historial 360°',
        description: `${cantFacturas} facturas, ${cantOrdenes} órdenes. Total: $${totalComprado}`,
        variant: 'success',
      });
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo cargar el historial 360°', variant: 'destructive' });
    }
  };

  const totalConEmail = clientes.filter((c) => c.email && String(c.email).trim()).length;
  const totalConTelefono = clientes.filter((c) => c.telefono && String(c.telefono).trim()).length;

  return (
    <div className="min-h-screen pt-3 pb-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-300">
              DIRECTORIO Y CRM · SRI
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Clientes</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Gestión de cartera de clientes, datos de facturación electrónica y trazabilidad 360°.
            </p>
          </div>
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-950/25 transition-colors whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            + Nuevo Cliente
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-sky-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Clientes</span>
            <Users className="h-4 w-4 shrink-0 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{clientes.length}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Registros en el directorio</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Con Correo Electrónico (SRI)</span>
            <Mail className="h-4 w-4 shrink-0 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalConEmail}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Clientes listos para RIDE por email</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Con Teléfono / WhatsApp</span>
            <Phone className="h-4 w-4 shrink-0 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalConTelefono}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Clientes contactables por WhatsApp</div>
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por nombre, cédula o RUC..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-md px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      {loading ? (
        <p className="text-slate-600 dark:text-slate-400">Cargando clientes...</p>
      ) : (
        <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Cédula / RUC</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Nombre</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Teléfono</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Email</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Tipo</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => (
                <tr
                  key={c.id}
                  className={`border-t border-slate-200 dark:border-slate-800 transition-colors ${
                    esConsumidorFinalCliente(c)
                      ? 'bg-amber-50/70 dark:bg-slate-800/70 hover:bg-amber-100/80 dark:hover:bg-slate-700/70'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <td className={`px-4 py-3 ${esConsumidorFinalCliente(c) ? 'text-slate-800 dark:text-slate-100' : 'text-slate-900 dark:text-white'}`}>{c.numeroIdentificacion}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">
                        {iniciales(c.nombre)}
                      </div>
                      <div className="min-w-0">
                        <div className={`font-medium truncate ${esConsumidorFinalCliente(c) ? 'text-slate-800 dark:text-slate-100' : 'text-slate-900 dark:text-white'}`}>
                          {c.nombre}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{c.telefono || '-'}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{c.email || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      esConsumidorFinalCliente(c)
                        ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
                        : 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70'
                    }`}>
                      <CreditCard className="w-3 h-3 shrink-0" /> {esConsumidorFinalCliente(c) ? 'Consumidor Final' : 'Cliente'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => verHistorial360(c.id)} className="text-xs">
                        <FileText className="w-3 h-3 mr-1" /> Historial 360°
                      </Button>
                      <button
                        type="button"
                        onClick={() => abrirEditar(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" /> Editar
                      </button>
                      {c.telefono && waUrl(c.telefono) && (
                        <a
                          href={waUrl(c.telefono)}
                          target="_blank"
                          rel="noreferrer"
                          title="WhatsApp"
                          aria-label={`WhatsApp de ${c.nombre}`}
                          className="inline-flex items-center justify-center rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {clientes.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No se encontraron clientes
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
        Garantía: 30 días calendario desde la emisión de la factura de venta · Consulta cobertura en Garantías / Consulta IMEI.
      </div>

      {mostrarModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarModal(); }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editId ? 'Editar Cliente' : 'Nuevo Cliente'}
              </h2>
              <button
                type="button"
                onClick={cerrarModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Identificación *</label>
                <input
                  autoFocus
                  value={form.identificacion}
                  onChange={(e) => setForm((p) => ({ ...p, identificacion: e.target.value }))}
                  placeholder="Cédula o RUC"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Nombre *</label>
                <input
                  value={form.nombre}
                  onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Nombre o razón social"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Teléfono</label>
                <input
                  value={form.telefono}
                  onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                  placeholder="0999999999"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="correo@ejemplo.com"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Dirección</label>
                <input
                  value={form.direccion}
                  onChange={(e) => setForm((p) => ({ ...p, direccion: e.target.value }))}
                  placeholder="Dirección completa"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={cerrarModal}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardar}
                disabled={guardando}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold px-4 py-2.5 transition-colors"
              >
                <UserPlus className="h-4 w-4" />
                {guardando ? 'Guardando...' : editId ? 'Guardar cambios' : 'Crear Cliente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}