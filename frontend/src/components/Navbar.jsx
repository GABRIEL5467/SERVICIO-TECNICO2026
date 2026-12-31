import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  FileText,
  Box,
  Truck,
  BarChart3,
  LogOut,
  Menu,
  ChevronRight,
  ScanLine,
  Store,
  Receipt,
  CreditCard,
  WalletCards,
  Bot,
  Search,
  Cpu,
  Users,
  Database,
  Globe,
  PieChart,
  Settings,
  Shield,
  Calendar,
  Bell,
  Circle,
  X,
  Command,
  ChevronLeft,
  BookOpen,
} from 'lucide-react';
import { ordenesAPI } from '../services/api';
import { rmaAPI } from '../services/api';
import { carteraAPI } from '../services/api';

const roleLabels = {
  ADMIN: 'Administrador',
  RECEPCION: 'Recepcion',
  TECNICO: 'Tecnico',
};

const MODULOS = [
  {
    id: 'tablero',
    label: 'Tablero',
    Icon: LayoutDashboard,
    path: '/',
    roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
    dropdown: false,
  },
  {
    id: 'servicio-tecnico',
    label: 'Servicio Técnico',
    Icon: FileText,
    roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
    paths: ['/ordenes', '/proformas'],
    dropdown: true,
    items: [
      {
        path: '/ordenes',
        label: 'Órdenes de Servicio',
        Icon: FileText,
        subtitle: 'Ingresos, diagnóstico IA y estados',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Pendientes',
        badgeVariant: 'amber',
      },
      {
        path: '/proformas',
        label: 'Proformas / Presupuestos',
        Icon: Truck,
        subtitle: 'Cotizaciones técnicas con IVA 15%',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/garantias',
        label: 'Garantías / Consulta IMEI',
        Icon: Shield,
        subtitle: 'Trazabilidad y dictamen de cobertura',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/mantenimiento-preventivo',
        label: 'Mantenimiento Preventivo',
        Icon: Calendar,
        subtitle: 'Recordatorios post-venta con IA y WhatsApp',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Vencidos',
        badgeVariant: 'rose',
      },
    ],
  },
  {
    id: 'ventas-caja',
    label: 'Ventas y Caja',
    Icon: CreditCard,
    roles: ['ADMIN', 'RECEPCION'],
    paths: ['/pos', '/facturas', '/clientes', '/gastos'],
    dropdown: true,
    items: [
      {
        path: '/pos',
        label: 'Punto de Venta (POS)',
        Icon: Store,
        subtitle: 'Facturación rápida y escáner IMEI/Serie',
        roles: ['ADMIN', 'RECEPCION'],
      },
       {
         path: '/facturas',
         label: 'Historial de Facturas',
         Icon: Receipt,
         subtitle: 'Consulta, reimpresión RIDE y anulación',
         roles: ['ADMIN', 'RECEPCION'],
       },
       {
         path: '/facturas/nueva',
         label: 'Nueva Factura de Venta',
         Icon: Receipt,
         subtitle: 'Emisión de factura de venta',
         roles: ['ADMIN', 'RECEPCION'],
       },
      {
        path: '/clientes',
        label: 'Clientes',
        Icon: Users,
        subtitle: 'Gestión de clientes y vínculo con facturación',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/gastos',
        label: 'Gastos Operativos',
        Icon: WalletCards,
        subtitle: 'Caja chica y gastos del negocio',
        roles: ['ADMIN', 'RECEPCION'],
      },
    ],
  },
  {
    id: 'cobranza',
    label: 'Cobranza',
    Icon: WalletCards,
    roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
    paths: ['/cuentas-por-cobrar'],
    dropdown: true,
    items: [
      {
        id: 'cuentas-por-cobrar',
        path: '/cuentas-por-cobrar',
        label: 'Cuentas por Cobrar',
        Icon: CreditCard,
        subtitle: 'Cartera, abonos y cronogramas',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Vencidas',
        badgeVariant: 'rose',
      },
      {
        id: 'cobro-ia',
        path: '/cuentas-por-cobrar',
        label: '🤖 Cobro IA',
        Icon: Bot,
        subtitle: 'Redactar mensajes de cobro con IA',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        state: { abrirCobroIA: true },
      },
      {
        id: 'cierres-caja',
        path: '/cierres-caja',
        label: 'Cierres de Caja Guardados',
        Icon: FileText,
        subtitle: 'Historial de cortes diarios y arqueos',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
    ],
  },
  {
    id: 'contabilidad',
    label: 'Contabilidad',
    Icon: BookOpen,
    roles: ['ADMIN', 'RECEPCION'],
    paths: ['/contabilidad/plan-cuentas', '/contabilidad/asientos', '/contabilidad/reportes-financieros', '/contabilidad/retenciones', '/contabilidad/nomina', '/contabilidad/cierres-periodo'],
    dropdown: true,
    items: [
      {
        id: 'plan-cuentas',
        path: '/contabilidad/plan-cuentas',
        label: 'Plan de Cuentas',
        Icon: FileText,
        subtitle: 'Catálogo de cuentas NIIF Ecuador',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        id: 'asientos',
        path: '/contabilidad/asientos',
        label: 'Asientos Contables',
        Icon: FileText,
        subtitle: 'Libro diario y asientos manuales',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        id: 'reportes-financieros',
        path: '/contabilidad/reportes-financieros',
        label: 'Reportes Financieros',
        Icon: BarChart3,
        subtitle: 'Estados financieros y libros',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        id: 'retenciones',
        path: '/contabilidad/retenciones',
        label: 'Retenciones y Tesorería',
        Icon: Receipt,
        subtitle: 'Retenciones de IVA/IEEC y movimientos de tesorería',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        id: 'nomina',
        path: '/contabilidad/nomina',
        label: 'Nómina y Roles de Pago',
        Icon: WalletCards,
        subtitle: 'Empleados y roles de pago NIIF',
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION'],
      },
      {
        id: 'cierres-periodo',
        path: '/contabilidad/cierres-periodo',
        label: 'Cierres de Período Contable',
        Icon: Calendar,
        subtitle: 'Cierre mensual y cierre anual del contable',
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR'],
      },
      {
        id: 'notas-credito',
        path: '/contabilidad/notas-credito',
        label: 'Notas de Crédito SRI',
        Icon: Receipt,
        subtitle: 'Emisión NC tipo 04, PDF RIDE y anulación',
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION'],
      },
    ],
  },
  {
    id: 'tesoreria',
    label: 'Tesorería',
    Icon: WalletCards,
    roles: ['ADMIN', 'RECEPCION'],
    paths: ['/tesoreria/movimientos'],
    dropdown: true,
    items: [
      {
        id: 'tesoreria-movimientos',
        path: '/tesoreria/movimientos',
        label: 'Cobros y Pagos',
        Icon: CreditCard,
        subtitle: 'Movimientos de caja y banco',
        roles: ['ADMIN', 'RECEPCION'],
      },
    ],
  },
  {
    id: 'inventario-compras',
    label: 'Inventario y Compras',
    Icon: Box,
    roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
    paths: ['/repuestos', '/escaner-factura'],
    dropdown: true,
    items: [
      {
        path: '/repuestos',
        label: 'Catálogo y Stock (IMEIs)',
        Icon: Search,
        subtitle: 'Productos, códigos SOP y series disponibles',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/escaner-factura',
        label: 'Escáner Facturas IA (Compras)',
        Icon: ScanLine,
        subtitle: 'Carga automática de facturas de proveedores',
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/kardex',
        label: 'Kardex y Auditoría',
        Icon: Database,
        subtitle: 'Movimientos de inventario',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/garantias-proveedor',
        label: 'Garantías a Proveedores (RMA)',
        Icon: Shield,
        subtitle: 'Envío y seguimiento de equipos en garantía por IMEI/Serie',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'En trámite',
        badgeVariant: 'blue',
      },
    ],
  },
  {
    id: 'reportes-ia',
    label: 'Reportes e IA',
    Icon: BarChart3,
    roles: ['ADMIN'],
    paths: ['/reportes'],
    dropdown: true,
    items: [
      {
        path: '/reportes',
        label: 'Reportes Generales',
        Icon: PieChart,
        subtitle: 'Estadísticas de órdenes, ventas y movimientos',
        roles: ['ADMIN'],
      },
      {
        path: '/reportes',
        label: '🔧 Comisiones Técnicos',
        Icon: Users,
        subtitle: 'Comisiones por técnico',
        roles: ['ADMIN'],
        state: { activeTab: 'comisiones' },
      },
      {
        path: '/analista-negocio',
        label: 'Analista de Negocio IA',
        Icon: Cpu,
        subtitle: 'Consultas ejecutivas en lenguaje natural',
        roles: ['ADMIN'],
      },
      {
        path: '/predictor-compras',
        label: 'Predictor de Compras IA',
        Icon: Box,
        subtitle: 'Reabastecimiento sugerido',
        roles: ['ADMIN'],
      },
    ],
  },
  {
    id: 'administracion',
    label: 'Administración',
    Icon: Settings,
    roles: ['ADMIN'],
    paths: ['/usuarios', '/herramientas', '/configuracion-empresa'],
    dropdown: true,
    items: [
       {
         path: '/usuarios',
         label: 'Usuarios y Roles',
         Icon: Users,
         subtitle: 'Gestión de personal y permisos',
         roles: ['ADMIN'],
       },
       {
         path: '/configuracion-empresa',
         label: '🏢 Configuración Empresa',
         Icon: Settings,
         subtitle: 'Datos tributarios y facturación',
         roles: ['ADMIN'],
       },
      {
        path: '/herramientas',
        label: 'Herramientas y Respaldos',
        Icon: Database,
        subtitle: 'Utilidades del sistema y configuración',
        roles: ['ADMIN'],
      },
    ],
  },
  {
    id: 'portal-publico',
    label: 'Portal Público',
    Icon: Globe,
    roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
    paths: ['/consulta-orden'],
    dropdown: true,
    items: [
      {
        path: '/consulta-orden',
        label: 'Consulta de Orden (Público)',
        Icon: Globe,
        subtitle: 'Consulta de estado y aprobación de presupuesto sin iniciar sesión',
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
    ],
  },
];

const BADGE_STYLES = {
  amber: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  rose: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  blue: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
};

const isModuleActive = (pathname, paths) =>
  paths.some((p) => pathname === p || pathname.startsWith(p + '/'));

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busquedaMenu, setBusquedaMenu] = useState('');

  const normalize = (s) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const resultadosMenu = useMemo(() => {
    const q = normalize(busquedaMenu);
    if (!q) return [];
    const out = [];
    MODULOS.filter((m) => m.roles.includes(user.rol)).forEach((modulo) => {
      const entries = modulo.dropdown
        ? (modulo.items || []).filter((i) => i.roles.includes(user.rol))
        : [{ label: modulo.label, path: modulo.path, Icon: modulo.Icon }];
      entries.forEach((e) => {
        const hay = normalize(`${e.label} ${e.path}`).includes(q);
        if (hay) out.push({ label: e.label, path: e.path, Icon: e.Icon || modulo.Icon });
      });
    });
    return out;
  }, [busquedaMenu, user.rol, MODULOS]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState({
    ordenesPendientes: 0,
    rmaEnTramite: 0,
    cobranzaVencidas: 0,
  });
  const [loadingNotif, setLoadingNotif] = useState(true);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  const fetchNotificaciones = useCallback(async () => {
    try {
      const [ordenesRes, rmaRes, carteraRes] = await Promise.allSettled([
        ordenesAPI.listar(),
        rmaAPI.listado(),
        carteraAPI.resumen(),
      ]);

      let ordenesPendientes = 0;
      let rmaEnTramite = 0;
      let cobranzaVencidas = 0;

      if (ordenesRes.status === 'fulfilled') {
        const data = ordenesRes.value.data || [];
        ordenesPendientes = data.filter((o) => o.estado === 'INGRESADA' || o.estado === 'DIAGNOSTICO').length;
      }
      if (rmaRes.status === 'fulfilled') {
        const data = rmaRes.value.data || {};
        const listado = data.listado || [];
        rmaEnTramite = listado.filter((r) => r.estadoRma === 'ENVIADO_PROVEEDOR').length;
      }
      if (carteraRes.status === 'fulfilled') {
        const data = carteraRes.value.data || {};
        cobranzaVencidas = data.facturasVencidas || 0;
      }

      setNotificaciones({ ordenesPendientes, rmaEnTramite, cobranzaVencidas });
    } catch (e) {
      // silencioso
    } finally {
      setLoadingNotif(false);
    }
  }, []);

  useEffect(() => {
    fetchNotificaciones();
  }, [fetchNotificaciones]);

  const totalNotif = notificaciones.ordenesPendientes + notificaciones.rmaEnTramite + notificaciones.cobranzaVencidas;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (openDropdown !== null && dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown, notifOpen]);

  const toggleDropdown = (id, e) => {
    if (e) e.stopPropagation();
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const handleSearch = useCallback(
    (e) => {
      e.preventDefault();
      if (!searchQuery.trim()) return;
      navigate(`/ordenes?buscar=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    },
    [searchQuery, navigate]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setOpenDropdown(null);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) return null;

  const iniciales = user.nombre
    ? user.nombre
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'US';

  const activeModule = MODULOS.find((m) => {
    if (m.path) return location.pathname === m.path;
    return isModuleActive(location.pathname, m.paths);
  });

  const badgeStyle = (variant) => {
    const base = 'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-tighter shadow-sm';
    return `${base} ${BADGE_STYLES[variant] || BADGE_STYLES.amber}`;
  };

  const notifBadgeCount = (campo) => {
    const c = notificaciones[campo];
    return c > 0 ? <span className="text-[10px] font-bold">{c}</span> : null;
  };

  const initialsColor = () => {
    const colors = ['from-blue-500 to-indigo-600', 'from-purple-500 to-pink-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-cyan-500 to-blue-600'];
    const hash = user.nombre.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const getBadgeField = (badgeLabel) => {
    const map = {
      Pendientes: 'ordenesPendientes',
      Vencidos: 'ordenesPendientes',
      'En trámite': 'rmaEnTramite',
      Vencidas: 'cobranzaVencidas',
    };
    return map[badgeLabel] || 'ordenesPendientes';
  };

  const sidebarWidth = collapsed ? 64 : 260;

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-slate-950/95 backdrop-blur-xl border-l border-white/10 shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${initialsColor()} flex items-center justify-center text-white font-bold`}>
                  {iniciales}
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-100 block">{user.nombre}</span>
                  <span className="text-xs text-slate-500">{roleLabels[user.rol] || user.rol}</span>
                </div>
              </div>
              <button onClick={() => setMobileOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto sidebar-scroll p-3 space-y-1">
              {MODULOS.filter((m) => m.roles.includes(user.rol)).map((modulo) => {
                const ActiveIcon = modulo.Icon;
                const isOpen = openDropdown === modulo.id;
                const isActive = activeModule === modulo;
                if (!modulo.dropdown) {
                  return (
                    <NavLink
                      key={modulo.id}
                      to={modulo.path}
                      end={modulo.path === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive: navActive }) =>
                        `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                          navActive || isActive
                            ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`
                      }
                    >
                      <ActiveIcon className="w-4 h-4" />
                      {modulo.label}
                    </NavLink>
                  );
                }
                return (
                  <div key={modulo.id} className="border border-white/5 rounded-xl overflow-hidden">
                    <button
                      onClick={(e) => toggleDropdown(modulo.id, e)}
                      className={`flex items-center justify-between w-full px-4 py-3 text-left transition-colors ${
                        isActive || isOpen ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <ActiveIcon className="w-4 h-4" />
                        <span className="text-sm font-medium">{modulo.label}</span>
                      </div>
                      <ChevronRight className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="bg-white/5 border-t border-white/10 py-2">
                        {modulo.items.filter((item) => item.roles.includes(user.rol)).map((item) => {
                          const ItemIcon = item.Icon;
                          const itemActive = location.pathname === item.path;
                          return (
                            <NavLink
                              key={item.id || item.path}
                              to={item.path}
                              state={item.state}
                              onClick={() => setMobileOpen(false)}
                              className={({ isActive: navActive }) =>
                                `flex items-center gap-3 px-6 py-2.5 text-sm transition-all duration-200 ${
                                  navActive || itemActive
                                    ? 'bg-blue-600/20 text-blue-400 border-r-2 border-blue-500'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`
                              }
                            >
                              <ItemIcon className="w-3.5 h-3.5" />
                              {item.label}
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="p-3 border-t border-white/5">
              <button
                onClick={() => { setMobileOpen(false); logout(); }}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Left sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 w-[${sidebarWidth}px] bg-slate-950/90 backdrop-blur-2xl border-r border-white/10 shadow-2xl shadow-black/20 overflow-y-auto sidebar-scroll print:hidden`}
        style={{ width: sidebarWidth }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-4 py-5 border-b border-white/5 shrink-0 ${collapsed ? 'justify-center' : ''}`}>
          {!collapsed && (
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-shadow duration-300">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
                COMSOFT
              </span>
            </div>
          )}
          {collapsed && (
            <div className="flex items-center justify-center w-full cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Shield className="w-4 h-4 text-white" />
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200"
            title={collapsed ? 'Expandir' : 'Colapsar'}
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {/* Search rápido de módulos */}
        {!collapsed && (
          <div className="px-4 py-3 shrink-0 relative">
            <input
              autoFocus
              value={busquedaMenu}
              onChange={(e) => setBusquedaMenu(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { setBusquedaMenu(''); setSearchOpen(false); setMobileOpen(false); }
                else if (e.key === 'Enter' && resultadosMenu.length > 0) { navigate(resultadosMenu[0].path); setBusquedaMenu(''); setSearchOpen(false); setMobileOpen(false); }
              }}
              placeholder="Buscar"
              className="w-full bg-white/5 dark:bg-slate-800 border border-white/10 dark:border-slate-600 rounded-xl px-3 py-2 pl-9 pr-8 text-sm text-slate-100 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none placeholder-slate-500 transition-all"
            />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            {busquedaMenu.trim() !== '' && (
              <button
                onClick={() => setBusquedaMenu('')}
                className="absolute right-3 top-2.5 w-5 h-5 rounded-full bg-white/10 dark:bg-slate-700 text-slate-300 hover:text-white hover:bg-white/20 dark:hover:bg-slate-600 flex items-center justify-center text-xs"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {busquedaMenu.trim() !== '' && (
              <div className="mt-2 max-h-60 overflow-y-auto sidebar-scroll border border-white/10 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 shadow-lg z-[60]">
                {resultadosMenu.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">No se encontraron módulos</div>
                ) : (
                  resultadosMenu.map((item) => (
                    <button
                      key={item.path}
                      onClick={() => { navigate(item.path); setBusquedaMenu(''); setSearchOpen(false); setMobileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <item.Icon className="w-4 h-4 text-slate-400" />
                      <span className="font-medium">{item.label}</span>
                      <span className="ml-auto text-[10px] text-slate-400 dark:text-slate-500">{item.path}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Nav modules */}
        <div className="flex-1 sidebar-scroll px-1 py-1 space-y-0.5">
          {MODULOS.filter((m) => m.roles.includes(user.rol)).map((modulo) => {
            const ActiveIcon = modulo.Icon;
            const isOpen = openDropdown === modulo.id;
            const isActive = activeModule === modulo;

            if (!modulo.dropdown) {
              return (
                <NavLink
                  key={modulo.id}
                  to={modulo.path}
                  end={modulo.path === '/'}
                  className={({ isActive: navActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      navActive || isActive
                        ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-white/10' : ''}`}>
                    <ActiveIcon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div className="flex-1 text-left whitespace-nowrap">
                    <span className="text-slate-200">{modulo.label}</span>
                  </div>
                </NavLink>
              );
            }

            return (
              <div key={modulo.id} className="relative" ref={isOpen ? dropdownRef : null}>
                <button
                  onClick={(e) => toggleDropdown(modulo.id, e)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive || isOpen
                      ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isActive || isOpen ? 'bg-white/10' : ''}`}>
                    <ActiveIcon className={`w-5 h-5 ${isActive || isOpen ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                  <div className="flex-1 text-left whitespace-nowrap">
                    <span className="text-slate-200">{modulo.label}</span>
                  </div>
                  <ChevronRight
                    className={`ml-auto w-4 h-4 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="ml-8 space-y-0.5 border-l border-white/5 pl-2 py-0.5 min-w-[200px]">
                    {modulo.items
                      .filter((item) => item.roles.includes(user.rol))
                      .map((item) => {
                        const ItemIcon = item.Icon;
                        const itemActive = location.pathname === item.path;
                        return (
                          <NavLink
                            key={item.id || item.path}
                            to={item.path}
                            state={item.state}
                            onClick={() => setOpenDropdown(null)}
                            className={({ isActive: navActive }) =>
                              `flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-sm transition-all duration-200 ${
                                navActive || itemActive
                                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20'
                                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                              }`
                            }
                          >
                            <div className="w-5 h-5 rounded flex items-center justify-center shrink-0 bg-slate-800/50">
                              <ItemIcon className="w-3 h-3 text-slate-400" />
                            </div>
                            <span className="flex-1 text-left whitespace-nowrap text-slate-200 truncate">
                              {item.label}
                            </span>
                            {item.badge && notifBadgeCount(getBadgeField(item.badge))}
                          </NavLink>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom spacer + user + actions */}
        <div className="shrink-0 border-t border-white/5 pt-2 px-2">
          {!collapsed && (
            <>
              <div className="flex items-center gap-3 px-2 py-1">
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${initialsColor()} flex items-center justify-center text-white text-xs font-bold shadow-lg relative`}>
                  {iniciales}
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-950" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-semibold text-slate-200 truncate block">{user.nombre}</span>
                  <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider block">{roleLabels[user.rol] || user.rol}</span>
                </div>
              </div>
            </>
          )}
          <div className="mt-2 space-y-1">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200 border border-transparent hover:border-white/10 text-sm relative ${notifOpen ? 'bg-white/5' : ''}`}
              title="Notificaciones"
            >
              <Bell className="w-4 h-4" />
              {totalNotif > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white border-2 border-slate-950 px-1 animate-pulse">
                  {totalNotif > 9 ? '9+' : totalNotif}
                </span>
              )}
            </button>
            {notifOpen && !collapsed && (
              <div className="mt-2 space-y-1 px-2 pb-2 animate-in fade-in slide-in-from-left-2 duration-200">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Notificaciones</span>
                  <span className="text-xs text-slate-500">{totalNotif} pendientes</span>
                </div>
                <div className="space-y-0.5">
                  {notificaciones.ordenesPendientes > 0 && (
                    <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/ordenes'); setNotifOpen(false); }}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="text-sm text-slate-300">Órdenes pendientes</span>
                      </div>
                      <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.ordenesPendientes}</span>
                    </div>
                  )}
                  {notificaciones.rmaEnTramite > 0 && (
                    <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/garantias-proveedor'); setNotifOpen(false); }}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400" />
                        <span className="text-sm text-slate-300">RMA en trámite</span>
                      </div>
                      <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.rmaEnTramite}</span>
                    </div>
                  )}
                  {notificaciones.cobranzaVencidas > 0 && (
                    <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/cuentas-por-cobrar'); setNotifOpen(false); }}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="text-sm text-slate-300">Cobranza vencida</span>
                      </div>
                      <span className="bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.cobranzaVencidas}</span>
                    </div>
                  )}
                  {totalNotif === 0 && (
                    <div className="text-center py-2 text-[10px] text-slate-500">
                      Sin notificaciones pendientes
                    </div>
                  )}
                </div>
              </div>
            )}
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-all duration-200 text-sm font-medium"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
              <span className={collapsed ? 'absolute -left-10' : undefined}>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Search overlay modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] lg:hidden" onClick={() => setSearchOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-xl mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
              <form onSubmit={handleSearch} className="flex items-center">
                <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
                  placeholder="Buscar órdenes, clientes, IMEI…"
                  className="w-full bg-transparent px-4 py-4 text-lg text-slate-100 placeholder-slate-500 outline-none"
                  autoFocus
                />
                <kbd className="hidden sm:block mr-4 px-2 py-1 text-xs text-slate-500 bg-slate-800 rounded-lg border border-slate-700">
                  ESC
                </kbd>
              </form>
              {searchQuery && (
                <div className="border-t border-white/5 px-4 py-3">
                  <p className="text-xs text-slate-500">
                    Presiona <span className="text-slate-300 font-medium">Enter</span> para buscar en órdenes
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed left-4 top-4 z-[60] lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200 print:hidden"
        aria-label="Abrir menú"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </>
  );
}
