import { useState, useEffect, useMemo } from 'react';
import { ordenesAPI, repuestosAPI, diagnosticoIA } from '../services/api';
import { fetchPdfBlob } from '../utils/pdfDownloader';
import PdfViewerModal from '../components/proformas/PdfViewerModal';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Input, Label, Select, Modal } from '../components/ui';
import EscanerEtiquetaIA from '../components/ia/EscanerEtiquetaIA';
import MemoriaTallerIA from '../components/ia/MemoriaTallerIA';
import ModalControlCalidadIA from '../components/ia/ModalControlCalidadIA';
import DictadoVozOrden from '../components/ia/DictadoVozOrden';
import { useToast } from '../components/ui/Toast';
import {
  FileText, Plus, Clock, CheckCircle, Search, User, Mail, Home, Package, Download, Eye, Trash2, Edit3, Share2, X,
  ChevronDown, AlertCircle, Bot, Loader2, Camera, Mic,
} from 'lucide-react';

const estadoColors = {
  INGRESADA: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-400' },
  EN_PROCESO: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-400' },
  TERMINADA: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-400' },
  ENTREGADA: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', dot: 'bg-indigo-400' },
  ANULADA: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-400' },
};

const estadoAccent = {
  INGRESADA: 'border-l-amber-400',
  EN_PROCESO: 'border-l-blue-400',
  TERMINADA: 'border-l-emerald-400',
  ENTREGADA: 'border-l-indigo-400',
  ANULADA: 'border-l-slate-400',
};

const estadoOptions = [
  { value: 'todos', label: 'Todos los estados' },
  { value: 'INGRESADA', label: 'Ingresado' },
  { value: 'EN_PROCESO', label: 'En Proceso' },
  { value: 'TERMINADA', label: 'Terminada' },
  { value: 'ENTREGADA', label: 'Entregada' },
  { value: 'ANULADA', label: 'Anulada' },
];

const ComboField = ({ label, value, onChange, options, placeholder }) => {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const filtered = options.filter((o) => o.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className="space-y-1 relative">
      <Label className="text-xs font-semibold text-slate-600">{label}</Label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const val = e.target.value;
            setFilter(val);
            setOpen(true);
            onChange(val);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          className="input-base h-11 px-4 rounded-xl w-full"
        />
        {open && (
          <div className="absolute z-10 w-full mt-1 max-h-48 overflow-auto border border-input rounded-lg bg-background shadow-lg">
            {filtered.length > 0 ? (
              filtered.map((o) => (
                <div
                  key={o}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilter(o);
                    setOpen(false);
                    onChange(o);
                  }}
                  className="px-3 py-2 text-sm cursor-pointer hover:bg-accent border-b border-border/50 last:border-0"
                >
                  {o}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-xs text-muted-foreground">Sin coincidencias</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default function Ordenes() {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('todos');
  const [filterTab, setFilterTab] = useState('todas');
  const [openCreate, setOpenCreate] = useState(false);
  const [openDetail, setOpenDetail] = useState(false);
  const [mostrarEscaner, setMostrarEscaner] = useState(false);
  const [openVoz, setOpenVoz] = useState(false);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState(null);
  const [ordenEditando, setOrdenEditando] = useState(null);
  const [ordenEliminar, setOrdenEliminar] = useState(null);
  const [creating, setCreating] = useState(false);
  const [repuestosInventario, setRepuestosInventario] = useState([]);
  const [repuestosOrden, setRepuestosOrden] = useState([]);
  const [repuestoSearch, setRepuestoSearch] = useState({});
  const [repuestoDropdownOpen, setRepuestoDropdownOpen] = useState({});
  const [openEstadoEdit, setOpenEstadoEdit] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [ordenQC, setOrdenQC] = useState(null);
  const [targetEstadoQC, setTargetEstadoQC] = useState(null);
  const [diagnosticoIAResult, setDiagnosticoIAResult] = useState(null);
  const [generandoDiagnostico, setGenerandoDiagnostico] = useState(false);
  const { user } = useAuth();
  const { addToast } = useToast();

  const puedeCrear = user && (user.rol === 'ADMIN' || user.rol === 'RECEPCION');
  const puedeCambiarEstado = user && (user.rol === 'ADMIN' || user.rol === 'TECNICO');

  const marcasOpciones = useMemo(() => [...new Set(ordenes.map((o) => o.equipoMarca).filter(Boolean))], [ordenes]);
  const modelosOpciones = useMemo(() => [...new Set(ordenes.map((o) => o.equipoModelo).filter(Boolean))], [ordenes]);

  const [formData, setFormData] = useState({
    cliente: '', clienteCedula: '', clienteTelefono: '+593 ', clienteEmail: '', clienteDireccion: '',
    descripcion: '', equipoTipo: '', equipoMarca: '', equipoModelo: '',
    equipoNumeroSerie: '', equipoAccesorios: '', equipoEstadoFisico: '',
    chkEnciende: false, chkPantallaIntacta: false, chkCarcasaSinGolpes: false, chkTornillosCompletos: false, chkClienteRespaldo: false,
    observaciones: '',
  });

  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [clienteEncontrado, setClienteEncontrado] = useState(null);
  const [cedulaBusqueda, setCedulaBusqueda] = useState('');

  const handleBuscarCliente = async (cedula) => {
    if (!cedula || cedula.trim().length < 3) {
      addToast({ title: 'Cedula invalida', description: 'Ingresa al menos 3 caracteres de la cedula', variant: 'destructive' });
      return;
    }
    setBuscandoCliente(true);
    setClienteEncontrado(null);
    try {
      const response = await ordenesAPI.buscarCliente(cedula.trim());
      if (response.data && response.data.encontrado) {
        setClienteEncontrado(response.data);
        setFormData((p) => ({
          ...p,
          cliente: response.data.cliente || '',
          clienteCedula: response.data.clienteCedula || '',
          clienteTelefono: response.data.clienteTelefono ? ('+593 ' + response.data.clienteTelefono.replace('+593 ', '')) : '+593 ',
          clienteEmail: response.data.clienteEmail || '',
          clienteDireccion: response.data.clienteDireccion || '',
        }));
        addToast({ title: 'Cliente encontrado', description: 'Se cargaron los datos del cliente automaticamente', variant: 'success' });
      } else {
        setClienteEncontrado(false);
        addToast({ title: 'Cliente no encontrado', description: 'No se encontro un cliente registrado con esa cedula', variant: 'destructive' });
      }
    } catch (err) {
      setClienteEncontrado(false);
      addToast({ title: 'Error', description: err.response?.data?.message || err.message || 'No se pudo buscar el cliente', variant: 'destructive' });
    } finally {
      setBuscandoCliente(false);
    }
  };

  useEffect(() => {
    if (ordenEditando) {
      const tel = ordenEditando.clienteTelefono || '';
      setFormData({
        cliente: ordenEditando.cliente || '', clienteCedula: ordenEditando.clienteCedula || '', clienteTelefono: tel.startsWith('+593') ? tel : '+593 ' + tel,
        clienteEmail: ordenEditando.clienteEmail || '', clienteDireccion: ordenEditando.clienteDireccion || '',
        descripcion: ordenEditando.descripcion || '', equipoTipo: ordenEditando.equipoTipo || '',
        equipoMarca: ordenEditando.equipoMarca || '', equipoModelo: ordenEditando.equipoModelo || '',
        equipoNumeroSerie: ordenEditando.equipoNumeroSerie || '', equipoAccesorios: ordenEditando.equipoAccesorios || '',
        equipoEstadoFisico: ordenEditando.equipoEstadoFisico || '',
        chkEnciende: ordenEditando.chkEnciende ?? false,
        chkPantallaIntacta: ordenEditando.chkPantallaIntacta ?? false,
        chkCarcasaSinGolpes: ordenEditando.chkCarcasaSinGolpes ?? false,
        chkTornillosCompletos: ordenEditando.chkTornillosCompletos ?? false,
        chkClienteRespaldo: ordenEditando.chkClienteRespaldo ?? false,
        observaciones: ordenEditando.observaciones || '',
      });
      setRepuestosOrden((ordenEditando.repuestos || []).map((r) => ({
        repuestoId: r.repuestoId || r.id, cantidad: r.cantidad || 1, precioUnitario: r.precioUnitario || 0,
      })));
    } else {
      setFormData({ cliente: '', clienteCedula: '', clienteTelefono: '+593 ', clienteEmail: '', clienteDireccion: '', descripcion: '', equipoTipo: '', equipoMarca: '', equipoModelo: '', equipoNumeroSerie: '', equipoAccesorios: '', equipoEstadoFisico: '', chkEnciende: false, chkPantallaIntacta: false, chkCarcasaSinGolpes: false, chkTornillosCompletos: false, chkClienteRespaldo: false, observaciones: '' });
      setRepuestosOrden([]);
    }
  }, [ordenEditando]);

  useEffect(() => {
    cargarOrdenes();
    cargarRepuestos();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target;
      if (!target || !target.closest || !target.closest('.repuesto-dropdown-wrapper')) {
        setRepuestoDropdownOpen({});
      }
      if (!target || !target.closest || !target.closest('.estado-dropdown-wrapper')) {
        setOpenEstadoEdit(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const cargarRepuestos = async () => {
    try {
      const response = await repuestosAPI.listar();
      setRepuestosInventario(response.data || []);
    } catch (err) {
      console.error('Error cargando repuestos:', err);
    }
  };

  const agregarRepuesto = () => setRepuestosOrden([...repuestosOrden, { repuestoId: '', cantidad: 1, precioUnitario: '' }]);
  const quitarRepuesto = (index) => setRepuestosOrden(repuestosOrden.filter((_, i) => i !== index));
  const actualizarRepuestoCampo = (index, campo, valor) => {
    const nuevo = [...repuestosOrden];
    nuevo[index][campo] = valor;
    setRepuestosOrden(nuevo);
  };

  const cargarOrdenes = async () => {
    try {
      const response = await ordenesAPI.listar();
      setOrdenes(response.data || []);
    } catch (err) {
      console.error('Error cargando ordenes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const repuestoInvalido = repuestosOrden.find((r) => !r.repuestoId || !r.cantidad || !r.precioUnitario);
      if (repuestoInvalido) {
        addToast({
          title: 'Repuesto incompleto',
          description: 'Selecciona un producto, cantidad y precio para todos los repuestos antes de guardar',
          variant: 'destructive',
        });
        return;
      }

      if (ordenEditando) {
        await ordenesAPI.editar(ordenEditando.id, { ...formData, repuestos: repuestosOrden });
        setOrdenEditando(null);
      } else {
        const response = await ordenesAPI.crear({ ...formData, repuestos: repuestosOrden });
        const ordenCreada = response.data;
        if (ordenCreada?.clienteTelefono) {
          handleEnviarWhatsApp(ordenCreada);
        }
      }
      setOpenCreate(false);
      setOrdenEditando(null);
      setRepuestoSearch({});
      setRepuestoDropdownOpen({});
      setCedulaBusqueda('');
      setClienteEncontrado(null);
      cargarOrdenes();
      addToast({ title: 'Orden guardada', description: 'La orden se ha guardado correctamente', variant: 'success' });
    } catch (err) {
      const backendMsg = err.response?.data?.message || err.response?.data?.error || '';
      const detail = backendMsg || err.message || 'Error desconocido';
      console.error('Error guardando orden:', err);
      addToast({ title: 'Error guardando orden', description: detail, variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleCambiarEstadoSelect = async (id, nuevoEstado) => {
    if (!nuevoEstado) return;
    const orden = ordenes.find((o) => o.id === id);
    if (nuevoEstado === 'TERMINADA' && orden?.estado === 'EN_PROCESO') {
      setOrdenQC(orden);
      setTargetEstadoQC(nuevoEstado);
      setOpenEstadoEdit(null);
      return;
    }
    try {
      await ordenesAPI.actualizarEstado(id, nuevoEstado);
      cargarOrdenes();
      addToast({ title: 'Estado actualizado', description: 'El estado de la orden se ha actualizado', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleEditar = (orden) => { setOrdenEditando(orden); setOpenCreate(true); };
  const handleEliminar = (orden) => { setOrdenEliminar(orden); };
  const handleConfirmarEliminar = async () => {
    if (!ordenEliminar) return;
    try {
      await ordenesAPI.eliminar(ordenEliminar.id);
      setOrdenEliminar(null);
      cargarOrdenes();
      addToast({ title: 'Orden eliminada', description: 'La orden se ha eliminado correctamente', variant: 'success' });
    } catch (err) {
      setOrdenEliminar(null);
      addToast({ title: 'Error eliminando orden', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleEnviarWhatsApp = (orden) => {
    const telefono = orden.clienteTelefono;
    if (!telefono) {
      addToast({ title: 'Sin telefono', description: 'El cliente no tiene numero de telefono registrado', variant: 'destructive' });
      return;
    }
    const telefonoLimpio = telefono.replace(/\s|-|\(|\)|/g, '');
    const repuestosTexto = orden.repuestos && orden.repuestos.length > 0
      ? orden.repuestos.map((r) => `- ${r.repuestoNombre || r.nombre || 'Repuesto'}: ${r.cantidad || 0} x $${r.precioUnitario || 0}`).join('%0A')
      : 'Sin repuestos';
    const mensaje = `*Soporte COMSOFT - Orden de Servicio*\n*#${orden.id}*\n\n*Cliente:* ${orden.cliente}\n*Cedula:* ${orden.clienteCedula || 'No registrada'}\n*Telefono:* ${orden.clienteTelefono}\n*Email:* ${orden.clienteEmail || 'No registrado'}\n*Direccion:* ${orden.clienteDireccion || 'No registrada'}\n*Estado:* ${orden.estado}\n*Fecha:* ${orden.fechaCreacion || 'N/A'}\n\n*Descripcion:* ${orden.descripcion || 'Sin descripción'}\n\n*Equipo:*\nTipo: ${orden.equipoTipo || 'N/A'}\nMarca: ${orden.equipoMarca || 'N/A'}\nModelo: ${orden.equipoModelo || 'N/A'}\nSerie: ${orden.equipoNumeroSerie || 'N/A'}\nAccesorios: ${orden.equipoAccesorios || 'N/A'}\nEstado fisico: ${orden.equipoEstadoFisico || 'N/A'}\n\n*Repuestos:*\n${repuestosTexto}\n\n*Observaciones:* ${orden.observaciones || 'Sin observaciones'}\n\nGracias por confiar en nosotros.`;
    window.open(`https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const handleGenerarDiagnosticoIA = async () => {
    if (!ordenSeleccionada) return;
    setGenerandoDiagnostico(true);
    setDiagnosticoIAResult(null);
    try {
      const equipo = [ordenSeleccionada.equipoTipo, ordenSeleccionada.equipoMarca, ordenSeleccionada.equipoModelo].filter(Boolean).join(' ');
      const response = await diagnosticoIA.generar({
        equipo: equipo || 'No especificado',
        fallaCliente: ordenSeleccionada.descripcion || 'No reportada',
        observacionesRecepcion: ordenSeleccionada.observaciones || '-',
        notasTecnico: '',
      });
      setDiagnosticoIAResult(response.data);
    } catch (err) {
      addToast({ title: 'Error IA', description: err.response?.data?.message || err.message, variant: 'destructive' });
    } finally {
      setGenerandoDiagnostico(false);
    }
  };

  const copiarAlPortapapeles = (texto) => {
    navigator.clipboard.writeText(texto || '').then(() => {
      addToast({ title: 'Copiado', description: 'Se copio al portapapeles', variant: 'success' });
    }).catch(() => {
      addToast({ title: 'Error', description: 'No se pudo copiar al portapapeles', variant: 'destructive' });
    });
  };

  const handleEnviarWhatsAppDiagnostico = () => {
    if (!ordenSeleccionada?.clienteTelefono) {
      addToast({ title: 'Sin telefono', description: 'El cliente no tiene numero de telefono registrado', variant: 'destructive' });
      return;
    }
    if (!diagnosticoIAResult?.mensajeWhatsapp) {
      addToast({ title: 'Sin mensaje', description: 'No hay mensaje de WhatsApp generado', variant: 'destructive' });
      return;
    }
    const telefonoLimpio = ordenSeleccionada.clienteTelefono.replace(/\s|-|\(|\)|/g, '');
    window.open(`https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(diagnosticoIAResult.mensajeWhatsapp)}`, '_blank');
  };

  const handleEscanerResultado = (data) => {
    setFormData((p) => ({
      ...p,
      equipoTipo: data.tipoEquipo || p.equipoTipo,
      equipoMarca: data.marca || p.equipoMarca,
      equipoModelo: data.modelo || p.equipoModelo,
      equipoNumeroSerie: data.numeroSerie || p.equipoNumeroSerie,
    }));
    setMostrarEscaner(false);
    addToast({ title: 'Etiqueta leída', description: 'Datos del equipo cargados automaticamente', variant: 'success' });
  };

  const handleResultadoVoz = (data) => {
    setFormData((p) => ({
      ...p,
      cliente: data.clienteNombre || p.cliente,
      equipoTipo: data.tipoEquipo || p.equipoTipo,
      equipoMarca: data.marca || p.equipoMarca,
      equipoModelo: data.modelo || p.equipoModelo,
      descripcion: data.fallaReportada || p.descripcion,
      equipoAccesorios: data.accesoriosEntregados || p.equipoAccesorios,
      equipoEstadoFisico: data.observacionesFisicas || p.equipoEstadoFisico,
    }));
    setOpenVoz(false);
    addToast({ title: 'Voz procesada', description: 'Datos extraídos de la transcripción de voz', variant: 'success' });
  };

  const handleEnviarPdf = async (orden) => {
    if (!orden.clienteEmail) {
      addToast({ title: 'Sin email', description: 'El cliente no tiene email registrado', variant: 'destructive' });
      return;
    }
    try {
      await ordenesAPI.enviarPdf(orden.id);
      addToast({ title: 'PDF enviado', description: 'El comprobante se ha enviado al email del cliente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleVerPDF = async (id) => {
    try {
      const { blob, filename } = await fetchPdfBlob(ordenesAPI.pdfRecepcion(id));
      setPdf({ blob, nombre: filename });
    } catch (err) {
      addToast({ title: 'Error generando PDF', description: err.message || 'No se pudo generar el PDF', variant: 'destructive' });
    }
  };

  const handleVerDetalle = (orden) => { setOrdenSeleccionada(orden); setOpenDetail(true); };

  const formatFecha = (fecha) => {
    if (!fecha) return '-';
    return fecha.slice(0, 16).replace('T', ' ');
  };

  const filteredOrdenes = ordenes.filter((o) => {
    const matchSearch = o.cliente.toLowerCase().includes(search.toLowerCase()) ||
      o.descripcion.toLowerCase().includes(search.toLowerCase()) ||
      (o.equipoMarca && o.equipoMarca.toLowerCase().includes(search.toLowerCase())) ||
      (o.equipoModelo && o.equipoModelo.toLowerCase().includes(search.toLowerCase())) ||
      (o.equipoNumeroSerie && o.equipoNumeroSerie.toLowerCase().includes(search.toLowerCase()));
    const matchEstado = filterEstado === 'todos' || o.estado === filterEstado;
    let matchTab = true;
    if (filterTab === 'en-taller') matchTab = o.estado === 'INGRESADA' || o.estado === 'INGRESADO' || o.estado === 'EN_PROCESO';
    if (filterTab === 'listas-entrega') matchTab = o.estado === 'TERMINADA';
    if (filterTab === 'entregadas') matchTab = o.estado === 'ENTREGADA';
    return matchSearch && matchEstado && matchTab;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center animate-pulse">
            <FileText className="w-5 h-5 text-slate-900 dark:text-white" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Cargando ordenes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-slate-950 text-slate-900 dark:text-white pt-3 px-5 pb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-900/30 flex items-center justify-center shadow-sm border border-slate-200 dark:border-slate-800/30">
            <FileText className="w-5 h-5 text-slate-700 dark:text-slate-300" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-700/30">
              GESTIÓN DE REPARACIONES
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Órdenes de Servicio</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Recepción, diagnóstico, reparación y entrega de equipos con historial completo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto justify-end md:justify-start">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, equipo, descripción..."
              className="pl-10 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
          <Select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-blue-500"
          >
            {estadoOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
          {puedeCrear && (
            <Button onClick={() => { setOrdenEditando(null); setRepuestoSearch({}); setRepuestoDropdownOpen({}); setCedulaBusqueda(''); setClienteEncontrado(null); setOpenCreate(true); }} className="shadow-lg">
              <Plus className="w-4 h-4" />
              Nueva Orden
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">TOTAL ÓRDENES</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{ordenes.length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">EN RECEPCIÓN / DIAGNÓSTICO</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{ordenes.filter((o) => o.estado === 'INGRESADA' || o.estado === 'INGRESADO').length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-900/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">EN REPARACIÓN / ACTIVAS</p>
              <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{ordenes.filter((o) => o.estado === 'EN_PROCESO').length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-900/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">LISTAS / ENTREGADAS</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{ordenes.filter((o) => o.estado === 'TERMINADA' || o.estado === 'ENTREGADA').length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/10 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${filterTab === 'todas' ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-500'}`}>
              <Package className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Órdenes de Servicio ({filteredOrdenes.length})
            </h2>
          </div>
        </div>

        <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 mb-4">
          <button
            onClick={() => setFilterTab('todas')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${filterTab === 'todas' ? 'border-blue-600 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Todas
          </button>
          <button
            onClick={() => setFilterTab('en-taller')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${filterTab === 'en-taller' ? 'border-amber-600 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            En Taller / Activas
          </button>
          <button
            onClick={() => setFilterTab('listas-entrega')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${filterTab === 'listas-entrega' ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Listas para Entrega
          </button>
          <button
            onClick={() => setFilterTab('entregadas')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${filterTab === 'entregadas' ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Entregadas
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse divide-y divide-slate-100 dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-900/30">
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Nro.</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Cliente</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Equipo</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Estado</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase text-right">Fecha</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOrdenes.length > 0 ? (
                filteredOrdenes.map((orden) => (
                  <tr key={orden.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800/30 last:border-0 group ${estadoAccent[orden.estado] || 'border-l-slate-300'}`}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-900 dark:text-white">#{orden.id}</td>
                    <td className="px-4 py-3 text-sm font-medium">{orden.cliente}</td>
                    <td className="px-4 py-3 text-sm max-w-[150px] truncate">
                      {orden.equipoMarca || orden.equipoTipo ? (
                        <div>
                          <div className="font-medium text-slate-900 dark:text-white">{orden.equipoMarca || ''} {orden.equipoModelo || ''}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">{orden.equipoTipo || ''}</div>
                        </div>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 italic">Sin equipo</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {puedeCambiarEstado ? (
                        <div className="estado-dropdown-wrapper relative inline-block">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenEstadoEdit(openEstadoEdit === orden.id ? null : orden.id);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${estadoColors[orden.estado]?.bg} ${estadoColors[orden.estado]?.text} ${estadoColors[orden.estado]?.border} cursor-pointer hover:scale-105 transition-transform shadow-sm`}
                          >
                            <span className={`w-2 h-2 rounded-full ${estadoColors[orden.estado]?.dot}`}></span>
                            {orden.estado}
                            <ChevronDown className="w-3 h-3 ml-1" />
                          </button>
                          {openEstadoEdit === orden.id && (
                            <div className="absolute z-50 mt-1 w-32 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 shadow-lg">
                              {estadoOptions
                                .slice(1)
                                .filter((opt) => opt.value !== orden.estado)
                                .map((opt) => (
                                  <div
                                    key={opt.value}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCambiarEstadoSelect(orden.id, opt.value);
                                      setOpenEstadoEdit(null);
                                    }}
                                    className="px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                                  >
                                    {opt.label}
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${estadoColors[orden.estado]?.bg} ${estadoColors[orden.estado]?.text} ${estadoColors[orden.estado]?.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${estadoColors[orden.estado]?.dot}`}></span>
                          {orden.estado}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{formatFecha(orden.fechaCreacion)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleVerPDF(orden.id); }}
                          className="p-2 rounded-md text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                          title="Ver PDF Recepcion"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEnviarWhatsApp(orden); }}
                          className="p-2 rounded-md text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                          title="Enviar por WhatsApp"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEnviarPdf(orden); }}
                          className="p-2 rounded-md text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors"
                          title="Enviar PDF por Email"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEditar(orden); }}
                          className="p-2 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/30 transition-colors"
                          title="Editar orden"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEliminar(orden); }}
                          className="p-2 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                          title="Eliminar orden"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleVerDetalle(orden); }}
                          className="p-2 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/30 transition-colors"
                          title="Ver detalles"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 text-slate-400 dark:text-slate-500">
                        <FileText className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Sin órdenes de servicio encontradas</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm">
                        Cuando registres recepciones de equipos, aparecerán aquí para gestionar su reparación.
                      </p>
                      {puedeCrear && (
                        <button
                          onClick={() => { setOrdenEditando(null); setRepuestoSearch({}); setRepuestoDropdownOpen({}); setCedulaBusqueda(''); setClienteEncontrado(null); setOpenCreate(true); }}
                          className="inline-flex items-center gap-2 whitespace-nowrap px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-900/20 transition-colors"
                        >
                          <Plus className="w-4 h-4" /> + Crear Primera Orden de Servicio
                        </button>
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
        isOpen={openCreate}
        onClose={() => { setOpenCreate(false); setOrdenEditando(null); setRepuestoSearch({}); setRepuestoDropdownOpen({}); setCedulaBusqueda(''); setClienteEncontrado(null); }}
        title={ordenEditando ? 'Editar Orden de Servicio' : 'Nueva Orden de Servicio'}
        description={ordenEditando ? 'Modifica los datos de la orden seleccionada' : 'Registra una nueva orden de servicio en el sistema'}
        size="xl"
      >
        <form onSubmit={handleCrear} className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User className="w-3 h-3 text-blue-600" /> Datos del Cliente
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  value={cedulaBusqueda}
                  onChange={(e) => setCedulaBusqueda(e.target.value)}
                  placeholder="Cedula..."
                  className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 text-xs px-2 py-1.5 w-32"
                />
                <button
                  type="button"
                  onClick={() => handleBuscarCliente(cedulaBusqueda)}
                  disabled={buscandoCliente || !cedulaBusqueda.trim()}
                  className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                  title="Buscar cliente registrado"
                >
                  {buscandoCliente ? (
                    <Search className="w-3 h-3 animate-spin" />
                  ) : (
                    <Search className="w-3 h-3" />
                  )}
                  <span className="hidden sm:inline">Buscar</span>
                </button>
              </div>
            </h3>
            {clienteEncontrado === false && (
              <p className="text-[10px] text-destructive mt-2 mb-2">Cliente no registrado</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-slate-600">Nombre del cliente *</Label>
                <Input
                  type="text"
                  value={formData.cliente}
                  onChange={(e) => setFormData((p) => ({ ...p, cliente: e.target.value }))}
                  required
                  className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 h-11 px-4 rounded-xl w-full"
                />
              </div>
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-slate-600">Cedula / RUC</Label>
                <Input
                  type="text"
                  value={formData.clienteCedula}
                  onChange={(e) => setFormData((p) => ({ ...p, clienteCedula: e.target.value }))}
                  placeholder="0999999999"
                  className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 h-11 px-4 rounded-xl w-full"
                />
              </div>
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-slate-600">Direccion</Label>
                <Input type="text" value={formData.clienteDireccion} onChange={(e) => setFormData((p) => ({ ...p, clienteDireccion: e.target.value }))} placeholder="Direccion completa" className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 h-11 px-4 rounded-xl w-full" />
              </div>
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-slate-600">Telefono</Label>
                <Input
                  type="tel"
                  value={formData.clienteTelefono}
                  onChange={(e) => {
                    const val = e.target.value;
                    const cleaned = val.replace('+593 ', '');
                    setFormData((p) => ({ ...p, clienteTelefono: '+593 ' + cleaned }));
                  }}
                  placeholder="099 123 4567"
                  className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 h-11 px-4 rounded-xl w-full"
                />
              </div>
              <div className="md:col-span-12 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-slate-600">Email</Label>
                <Input type="email" value={formData.clienteEmail} onChange={(e) => setFormData((p) => ({ ...p, clienteEmail: e.target.value }))} placeholder="cliente@correo.com" className="input-base border-blue-50 focus:ring-blue-500 focus:border-blue-500 h-11 px-4 rounded-xl w-full" />
              </div>
            </div>
          </div>

          <div className="space-y-3 mt-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Package className="w-3 h-3 text-emerald-600" /> Datos del Equipo
              </h3>
              {!mostrarEscaner && puedeCrear && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarEscaner(true)}
                    className="px-3 py-1.5 rounded-lg border border-blue-500 text-blue-600 hover:bg-blue-50 text-xs font-medium transition-colors flex items-center gap-1"
                  >
                    <Camera className="w-3 h-3 mr-1.5" /> Escanear Etiqueta IA
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenVoz(true)}
                    className="px-3 py-1.5 rounded-lg border border-cyan-500 text-cyan-600 hover:bg-cyan-50 text-xs font-medium transition-colors flex items-center gap-1"
                  >
                    <Mic className="w-3 h-3 mr-1.5" /> Dictar por Voz
                  </button>
                </div>
              )}
            </div>
            {mostrarEscaner && (
              <div className="md:col-span-full mb-4">
                <EscanerEtiquetaIA onResultado={handleEscanerResultado} />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Tipo de equipo</Label>
                <Select value={formData.equipoTipo} onChange={(e) => setFormData((p) => ({ ...p, equipoTipo: e.target.value }))} className="input-base border-emerald-50 focus:ring-emerald-500 focus:border-emerald-500">
                  <option value="">Seleccionar tipo</option>
                  <option value="Celular">Celular</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Tablet">Tablet</option>
                  <option value="Computador">Computador / PC</option>
                  <option value="Consola">Consola</option>
                  <option value="Otro">Otro</option>
                </Select>
              </div>
              <ComboField
                label="Marca"
                value={formData.equipoMarca}
                onChange={(v) => setFormData((p) => ({ ...p, equipoMarca: v }))}
                options={marcasOpciones}
                placeholder="Samsung, Apple..."
              />
              <ComboField
                label="Modelo"
                value={formData.equipoModelo}
                onChange={(v) => setFormData((p) => ({ ...p, equipoModelo: v }))}
                options={modelosOpciones}
                placeholder="Galaxy S23, MacBook..."
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Numero de Serie</Label>
                <Input type="text" value={formData.equipoNumeroSerie} onChange={(e) => setFormData((p) => ({ ...p, equipoNumeroSerie: e.target.value }))} placeholder="SN123456789" className="input-base border-emerald-50 focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div className="space-y-1.5 lg:col-span-2">
                <Label className="text-xs font-semibold text-slate-600">Accesorios entregados</Label>
                <Input type="text" value={formData.equipoAccesorios} onChange={(e) => setFormData((p) => ({ ...p, equipoAccesorios: e.target.value }))} placeholder="Cargador, funda..." className="input-base border-emerald-50 focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Estado fisico</Label>
                <Select value={formData.equipoEstadoFisico} onChange={(e) => setFormData((p) => ({ ...p, equipoEstadoFisico: e.target.value }))} className="input-base border-emerald-50 focus:ring-emerald-500 focus:border-emerald-500">
                  <option value="">Seleccionar estado</option>
                  <option value="Nuevo / Como nuevo">Nuevo / Como nuevo</option>
                  <option value="Bueno">Bueno</option>
                  <option value="Regular">Regular</option>
                  <option value="Malo / Deteriorado">Malo / Deteriorado</option>
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Checklist de Estado Físico y Seguridad (Ingreso)
              </h3>
              <span className="text-[10px] font-medium text-emerald-800/80">Marca cada item verificado durante la recepción</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { key: 'chkEnciende', label: 'Enciende' },
                { key: 'chkPantallaIntacta', label: 'Pantalla intacta' },
                { key: 'chkCarcasaSinGolpes', label: 'Carcasa sin golpes' },
                { key: 'chkTornillosCompletos', label: 'Tornillos completos' },
                { key: 'chkClienteRespaldo', label: 'Cliente respaldó información' },
              ].map((item) => (
                <label key={item.key} className="flex items-start gap-2 rounded-lg bg-white/80 border border-emerald-100 px-3 py-2 cursor-pointer hover:bg-white">
                  <input
                    type="checkbox"
                    checked={!!formData[item.key]}
                    onChange={(e) => setFormData((p) => ({ ...p, [item.key]: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm text-slate-700">{item.label}</span>
                </label>
              ))}
            </div>
            <p className="text-[11px] text-emerald-900/70 mt-2">Contraseña/patrón de prueba: registrado en sistema.</p>
          </div>

          <div className="space-y-2 mt-4">
            <Label className="text-xs font-semibold text-slate-600">Descripcion del servicio *</Label>
            <textarea
              value={formData.descripcion}
              onChange={(e) => setFormData((p) => ({ ...p, descripcion: e.target.value }))}
              rows={3} required
              className="input-base border-amber-50 focus:ring-amber-500 focus:border-amber-500"
              placeholder="Describe el problema o servicio solicitado..."
            />
          </div>

          <div className="space-y-2 mt-4">
            <Label className="text-xs font-semibold text-slate-600">Observaciones</Label>
            <textarea
              value={formData.observaciones}
              onChange={(e) => setFormData((p) => ({ ...p, observaciones: e.target.value }))}
              rows={2}
              className="input-base border-amber-50 focus:ring-amber-500 focus:border-amber-500"
              placeholder="Notas adicionales..."
            />
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Package className="w-3 h-3 text-purple-600" /> Repuestos
              </h3>
              <button onClick={agregarRepuesto} className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                <span className="text-blue-600 dark:text-blue-400">+</span> Agregar Repuesto
              </button>
            </div>
            <div className="space-y-4">
              {repuestosOrden.length === 0 ? (
                <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic">No hay repuestos asignados</p>
                </div>
              ) : (
                repuestosOrden.map((item, index) => {
                  const repuestoSel = repuestosInventario.find((r) => r.id == item.repuestoId);
                  return (
                    <div key={index} className="repuesto-dropdown-wrapper grid grid-cols-1 sm:grid-cols-4 gap-5 items-end bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                      <div className="sm:col-span-2 space-y-1 relative">
                        <Label className="mb-1 text-xs font-semibold text-slate-600">Producto</Label>
                        <div className="relative">
                          <Input
                            type="text"
                            value={repuestoSearch[index] !== undefined ? repuestoSearch[index] : (repuestoSel?.nombre || '')}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRepuestoSearch({ ...repuestoSearch, [index]: val });
                              setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: true });
                              if (!val) {
                                actualizarRepuestoCampo(index, 'repuestoId', '');
                                actualizarRepuestoCampo(index, 'precioUnitario', '');
                                return;
                              }
                              const match = repuestosInventario.find((r) => r.nombre.toLowerCase() === val.toLowerCase() || (r.codigo || '').toLowerCase() === val.toLowerCase());
                              if (match) {
                                actualizarRepuestoCampo(index, 'repuestoId', match.id);
                                if (item.precioUnitario === '') actualizarRepuestoCampo(index, 'precioUnitario', match.precioUnitario);
                                setRepuestoSearch({ ...repuestoSearch, [index]: match.nombre });
                                setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: false });
                              }
                            }}
                            onFocus={() => setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: true })}
                            onClick={(e) => { e.stopPropagation(); setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: true }); }}
                            placeholder="Buscar producto..."
                            className={`text-sm input-base border-purple-50 focus:ring-purple-500 focus:border-purple-500 pr-10 ${!item.repuestoId ? 'border-destructive/50 focus:border-destructive focus:ring-destructive/50' : ''} bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
                          />
                          {repuestoSearch[index] && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRepuestoSearch({ ...repuestoSearch, [index]: '' });
                                actualizarRepuestoCampo(index, 'repuestoId', '');
                                actualizarRepuestoCampo(index, 'precioUnitario', '');
                                setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: true });
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                              title="Limpiar"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        {!item.repuestoId && (
                          <p className="text-[10px] text-destructive/70 font-medium">Selecciona un producto</p>
                        )}
                        {repuestoDropdownOpen[index] && (
                          <div className="absolute z-50 mt-1 w-full max-h-60 overflow-auto border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 shadow-lg">
                            {repuestosInventario
                              .filter((r) => !repuestoSearch[index] || r.nombre.toLowerCase().includes(repuestoSearch[index].toLowerCase()) || (r.codigo || '').toLowerCase().includes(repuestoSearch[index].toLowerCase()))
                              .slice(0, 20)
                              .map((r) => (
                                <div
                                  key={r.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    actualizarRepuestoCampo(index, 'repuestoId', r.id);
                                    if (item.precioUnitario === '') actualizarRepuestoCampo(index, 'precioUnitario', r.precioUnitario);
                                    setRepuestoSearch({ ...repuestoSearch, [index]: r.nombre });
                                    setRepuestoDropdownOpen({ ...repuestoDropdownOpen, [index]: false });
                                  }}
                                  className="px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800/30 last:border-0"
                                >
                                  {r.nombre} ({r.codigo || 'Sin codigo'}) - Stock: {r.stock}{r.seriesDisponibles && r.seriesDisponibles.length > 0 ? ` - Series: ${r.seriesDisponibles.join(', ')}` : ''}
                                </div>
                              ))}
                            {repuestosInventario
                              .filter((r) => !repuestoSearch[index] || r.nombre.toLowerCase().includes(repuestoSearch[index].toLowerCase()) || (r.codigo || '').toLowerCase().includes(repuestoSearch[index].toLowerCase())).length === 0 && (
                              <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">No hay productos disponibles</div>
                            )}
                          </div>
                        )}
                        {repuestoSel && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Precio: ${repuestoSel.precioUnitario?.toFixed(2)} | Stock: {repuestoSel.stock}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label className="mb-1 text-xs font-semibold text-slate-600">Cantidad</Label>
                        <Input type="number" min="1" value={item.cantidad || ''} onChange={(e) => actualizarRepuestoCampo(index, 'cantidad', e.target.value)} className="text-sm" />
                      </div>
                      <div className="space-y-2">
                        <Label className="mb-1 text-xs font-semibold text-slate-600">Precio Unit.</Label>
                        <Input type="number" min="0" step="0.01" value={item.precioUnitario || ''} onChange={(e) => actualizarRepuestoCampo(index, 'precioUnitario', e.target.value)} className="text-sm" />
                      </div>
                      <div className="space-y-2">
                        <button onClick={() => quitarRepuesto(index)} className="w-full px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-medium hover:bg-rose-50 dark:hover:bg-rose-900/10 hover:text-rose-700 dark:hover:text-rose-400 transition-colors">
                          Quitar
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
              {repuestosOrden.length > 0 && (
                <div className="flex justify-end pt-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Subtotal: ${repuestosOrden.reduce((sum, item) => sum + ((item.precioUnitario || 0) * (item.cantidad || 0)), 0).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => setOpenCreate(false)} className="px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={creating} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-lg shadow-blue-900/20 transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
              {creating ? 'Guardando...' : ordenEditando ? 'Actualizar Orden' : 'Crear Orden de Servicio'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!ordenEliminar} onClose={() => setOrdenEliminar(null)} title="Eliminar Orden">
        <div className="space-y-4">
          <p className="text-slate-900 dark:text-white">
            ¿Estas seguro de eliminar la orden <strong>#{ordenEliminar?.id}</strong> del cliente <strong>{ordenEliminar?.cliente}</strong>?
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Esta accion no se puede deshacer.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setOrdenEliminar(null)} className="px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              Cancelar
            </button>
            <button onClick={handleConfirmarEliminar} disabled={creating} className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
              {creating ? 'Eliminando...' : 'Eliminar'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={openDetail} onClose={() => setOpenDetail(false)} title={`Detalle de Orden #${ordenSeleccionada?.id || '-'}`}>
        {!ordenSeleccionada ? (
          <div className="text-center py-10"><p className="text-slate-500 dark:text-slate-400">Cargando detalle...</p></div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Cliente</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{ordenSeleccionada.cliente}</p>
              </div>
              <div className="flex items-center gap-2">
                {puedeCambiarEstado ? (
                  <div className="estado-dropdown-wrapper relative inline-block">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenEstadoEdit(openEstadoEdit === ordenSeleccionada.id ? null : ordenSeleccionada.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${estadoColors[ordenSeleccionada.estado]?.bg} ${estadoColors[ordenSeleccionada.estado]?.text} ${estadoColors[ordenSeleccionada.estado]?.border} cursor-pointer hover:scale-105 transition-transform`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${estadoColors[ordenSeleccionada.estado]?.dot}`}></span>
                      {ordenSeleccionada.estado}
                      <ChevronDown className="w-3 h-3 ml-1" />
                    </button>
                    {openEstadoEdit === ordenSeleccionada.id && (
                      <div className="absolute z-50 mt-1 w-32 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 shadow-lg">
                        {estadoOptions
                          .slice(1)
                          .filter((opt) => opt.value !== ordenSeleccionada.estado)
                          .map((opt) => (
                            <div
                              key={opt.value}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCambiarEstadoSelect(ordenSeleccionada.id, opt.value);
                                setOpenEstadoEdit(null);
                              }}
                              className="px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                            >
                              {opt.label}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${estadoColors[ordenSeleccionada.estado]?.bg} ${estadoColors[ordenSeleccionada.estado]?.text} ${estadoColors[ordenSeleccionada.estado]?.border}`}>
                    {ordenSeleccionada.estado}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-3 h-3" /> Informacion del Cliente
                </h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{ordenSeleccionada.cliente}</p>
                      {ordenSeleccionada.clienteTelefono && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{ordenSeleccionada.clienteTelefono}</p>
                      )}
                    </div>
                  </div>
                  {ordenSeleccionada.clienteEmail && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{ordenSeleccionada.clienteEmail}</p>
                      </div>
                    </div>
                  )}
                  {ordenSeleccionada.clienteDireccion && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                        <Home className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div><p className="text-sm text-slate-500 dark:text-slate-400">{ordenSeleccionada.clienteDireccion}</p></div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Package className="w-3 h-3" /> Equipo a Reparar
                </h3>
                <div className="space-y-3">
                  {ordenSeleccionada.equipoTipo && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
                        <span className="text-indigo-600 dark:text-indigo-400">T</span>
                      </div>
                      <div><p className="text-sm font-medium text-slate-900 dark:text-white">{ordenSeleccionada.equipoTipo}</p></div>
                    </div>
                  )}
                  {ordenSeleccionada.equipoMarca && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
                        <span className="text-indigo-600 dark:text-indigo-400">M</span>
                      </div>
                      <div><p className="text-sm text-slate-500 dark:text-slate-400">{ordenSeleccionada.equipoMarca}</p></div>
                    </div>
                  )}
                  {ordenSeleccionada.equipoModelo && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
                        <span className="text-indigo-600 dark:text-indigo-400">M</span>
                      </div>
                      <div><p className="text-sm text-slate-500 dark:text-slate-400">{ordenSeleccionada.equipoModelo}</p></div>
                    </div>
                  )}
                  {ordenSeleccionada.equipoNumeroSerie && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center shrink-0">
                        <span className="text-indigo-600 dark:text-indigo-400">S</span>
                      </div>
                      <div><p className="text-sm text-slate-500 dark:text-slate-400">{ordenSeleccionada.equipoNumeroSerie}</p></div>
                    </div>
                  )}
                  {!ordenSeleccionada.equipoTipo && !ordenSeleccionada.equipoMarca && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 italic">Sin datos del equipo registrados</p>
                  )}
                </div>
              </div>
            </div>

            <MemoriaTallerIA
              ordenId={ordenSeleccionada.id}
              tipoEquipo={ordenSeleccionada.equipoTipo}
              marca={ordenSeleccionada.equipoMarca}
              modelo={ordenSeleccionada.equipoModelo}
              fallaActual={ordenSeleccionada.descripcion}
              estadoOrden={ordenSeleccionada.estado}
              onAplicarSolucion={(texto) => {
                setOrdenSeleccionada((prev) => (prev ? { ...prev, observaciones: texto } : prev));
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Descripcion del Servicio</h3>
                <div className="bg-slate-50 dark:bg-slate-800/30 rounded-lg p-4 border border-slate-100 dark:border-slate-700">
                          <p className="text-sm text-slate-500 dark:text-slate-400 whitespace-pre-line">{ordenSeleccionada.descripcion || 'Sin descripción'}</p>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Fechas</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0">
                      <span className="text-amber-600 dark:text-amber-400">C</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">Fecha Creacion</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{formatFecha(ordenSeleccionada.fechaCreacion)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0">
                      <span className="text-amber-600 dark:text-amber-400">A</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">Ultima Actualizacion</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{formatFecha(ordenSeleccionada.fechaActualizacion)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {ordenSeleccionada.repuestos && ordenSeleccionada.repuestos.length > 0 && (
              <div className="mt-4">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Repuestos Asignados</h3>
                <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Producto</th>
                        <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-center">Cantidad</th>
                        <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-right">Precio Unit.</th>
                        <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {ordenSeleccionada.repuestos.map((r) => (
                        <tr key={r.id || r.repuestoId}>
                          <td className="px-4 py-3 text-slate-900 dark:text-white">{r.nombre || r.descripcion || 'Repuesto'}</td>
                          <td className="px-4 py-3 text-center text-slate-900 dark:text-white">{r.cantidad}</td>
                          <td className="px-4 py-3 text-right text-slate-900 dark:text-white">${r.precioUnitario?.toFixed(2) || '0.00'}</td>
                          <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">${((r.precioUnitario || 0) * (r.cantidad || 1)).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {diagnosticoIAResult && (
              <div className="mt-6 rounded-xl border border-blue-200 dark:border-blue-900/30 bg-blue-50 dark:bg-blue-900/10 p-4">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Bot className="w-3 h-3 text-blue-600 dark:text-blue-400" /> Diagnostico IA (Jefe de Taller)
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Diagnostico Formal</p>
                      <p className="text-slate-900 dark:text-white whitespace-pre-line">{diagnosticoIAResult.diagnosticoFormal}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copiarAlPortapapeles(diagnosticoIAResult.diagnosticoFormal)}
                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Copiar diagnostico formal"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Mensaje WhatsApp</p>
                      <p className="text-slate-900 dark:text-white whitespace-pre-line">{diagnosticoIAResult.mensajeWhatsapp}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => copiarAlPortapapeles(diagnosticoIAResult.mensajeWhatsapp)}
                        className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Copiar mensaje WhatsApp"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={handleEnviarWhatsAppDiagnostico}
                        className="p-1.5 rounded-md text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                        title="Enviar por WhatsApp"
                      >
                        <Share2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Guia Tecnica</p>
                      <p className="text-slate-900 dark:text-white whitespace-pre-line">{diagnosticoIAResult.guiaTecnico}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copiarAlPortapapeles(diagnosticoIAResult.guiaTecnico)}
                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Copiar guia tecnica"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Repuestos Sugeridos</p>
                      <p className="text-slate-900 dark:text-white">{diagnosticoIAResult.repuestosSugeridos?.join(', ') || '-'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copiarAlPortapapeles(diagnosticoIAResult.repuestosSugeridos?.join(', ') || '')}
                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Copiar repuestos sugeridos"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
            <button
              onClick={handleGenerarDiagnosticoIA}
              disabled={generandoDiagnostico || !ordenSeleccionada}
              className="w-auto mt-4 px-4 py-2 rounded-lg border border-blue-200 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 disabled:opacity-50 transition-colors"
            >
              {generandoDiagnostico ? (
                <div className="flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Generando...
                </div>
              ) : (
                <>
                  <Bot className="w-3 h-3" />
                  Generar Diagnostico con IA
                </>
              )}
            </button>
          </div>
        )}
      </Modal>

      <ModalControlCalidadIA
        isOpen={!!ordenQC}
        orden={ordenQC}
        onCancel={() => { setOrdenQC(null); setTargetEstadoQC(null); }}
        onConfirm={async () => {
          if (!ordenQC || !targetEstadoQC) return;
          try {
            await ordenesAPI.actualizarEstado(ordenQC.id, targetEstadoQC);
            setOrdenQC(null);
            setTargetEstadoQC(null);
            cargarOrdenes();
            addToast({ title: 'Estado actualizado', description: 'El estado de la orden se ha actualizado', variant: 'success' });
          } catch (err) {
            addToast({ title: 'Error', description: err.response?.data?.message || err.message, variant: 'destructive' });
          }
        }}
      />

      <PdfViewerModal
        open={Boolean(pdf)}
        blob={pdf?.blob}
        nombreArchivo={pdf?.nombre}
        onClose={() => setPdf(null)}
      />

      <DictadoVozOrden
        isOpen={openVoz}
        onClose={() => setOpenVoz(false)}
        onResultado={handleResultadoVoz}
      />
    </div>
  );
}
