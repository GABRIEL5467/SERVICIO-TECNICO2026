import { useState, useEffect, useRef, useCallback } from 'react';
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
    paths: ['/usuarios', '/herramientas'],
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

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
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

  return (
    <>
      {/* Top floating navbar */}
      <nav className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[1600px]">
        <div className="relative bg-slate-950/60 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl shadow-black/20 overflow-hidden">
          {/* Gradient accent line */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
          
          <div className="px-4 sm:px-6">
            <div className="flex items-center justify-between h-14">
              {/* Logo */}
              <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-shadow duration-300">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400 hidden sm:block">
                  COMSOFT
                </span>
              </div>

              {/* Desktop nav items */}
              <div className="hidden lg:flex items-center gap-1 flex-1 justify-center px-4">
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
                          `flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                            navActive || isActive
                              ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`
                        }
                      >
                        <ActiveIcon className="w-4 h-4" />
                        <span className="hidden xl:block">{modulo.label}</span>
                      </NavLink>
                    );
                  }

                  return (
                    <div key={modulo.id} className="relative" ref={isOpen ? dropdownRef : null}>
                      <button
                        onClick={(e) => toggleDropdown(modulo.id, e)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                          isActive || isOpen
                            ? 'bg-blue-600/90 text-white shadow-lg shadow-blue-500/25'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <ActiveIcon className="w-4 h-4" />
                        <span className="hidden xl:block">{modulo.label}</span>
                        <ChevronRight
                          className={`w-3 h-3 transition-transform duration-200 ${
                            isOpen ? 'rotate-90' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="absolute z-50 left-1/2 -translate-x-1/2 top-full mt-2 w-[360px] bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/30 p-2 animate-in fade-in slide-in-from-top-2 duration-200">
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
                                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                                      navActive || itemActive
                                        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20'
                                        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                                    }`
                                  }
                                >
                                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800/60 text-slate-400 shrink-0">
                                    <ItemIcon className="w-4 h-4" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-slate-100 truncate">
                                        {item.label}
                                      </span>
                                      {item.badge && notifBadgeCount(getBadgeField(item.badge))}
                                    </div>
                                    <span className="text-xs text-slate-500 truncate block">
                                      {item.subtitle}
                                    </span>
                                  </div>
                                </NavLink>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Right side actions */}
              <div className="flex items-center gap-2">
                {/* Search button */}
                <button
                  onClick={() => setSearchOpen(true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200 border border-transparent hover:border-white/10"
                  title="Buscar (Ctrl+K)"
                >
                  <Search className="w-4 h-4" />
                  <span className="hidden md:flex items-center gap-1 text-xs text-slate-500">
                    <Command className="w-3 h-3" />
                    <span>K</span>
                  </span>
                </button>

                {/* Notifications */}
                <div className="relative" ref={notifOpen ? notifRef : null}>
                  <button
                    onClick={() => setNotifOpen(!notifOpen)}
                    className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200"
                    title="Notificaciones"
                  >
                    <Bell className="w-4 h-4" />
                    {totalNotif > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white border-2 border-slate-950 px-1 animate-pulse">
                        {totalNotif > 9 ? '9+' : totalNotif}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/30 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-semibold text-white">Notificaciones</span>
                        <span className="text-xs text-slate-500">{totalNotif} pendientes</span>
                      </div>
                      <div className="space-y-1">
                        {notificaciones.ordenesPendientes > 0 && (
                          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/ordenes'); setNotifOpen(false); }}>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-amber-400" />
                              <span className="text-sm text-slate-300">Órdenes pendientes</span>
                            </div>
                            <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-xs font-bold">{notificaciones.ordenesPendientes}</span>
                          </div>
                        )}
                        {notificaciones.rmaEnTramite > 0 && (
                          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/garantias-proveedor'); setNotifOpen(false); }}>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-blue-400" />
                              <span className="text-sm text-slate-300">RMA en trámite</span>
                            </div>
                            <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-xs font-bold">{notificaciones.rmaEnTramite}</span>
                          </div>
                        )}
                        {notificaciones.cobranzaVencidas > 0 && (
                          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { navigate('/cuentas-por-cobrar'); setNotifOpen(false); }}>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-rose-400" />
                              <span className="text-sm text-slate-300">Cobranza vencida</span>
                            </div>
                            <span className="bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded text-xs font-bold">{notificaciones.cobranzaVencidas}</span>
                          </div>
                        )}
                        {totalNotif === 0 && (
                          <div className="text-center py-4 text-sm text-slate-500">
                            Sin notificaciones pendientes
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User avatar + info */}
                <div className="hidden md:flex items-center gap-3 pl-3 border-l border-white/10">
                  <div className="flex flex-col items-end">
                    <span className="text-sm font-semibold text-slate-200 leading-tight">{user.nombre}</span>
                    <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{roleLabels[user.rol] || user.rol}</span>
                  </div>
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${initialsColor()} flex items-center justify-center text-white text-xs font-bold shadow-lg relative`}>
                    {iniciales}
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-950" />
                  </div>
                </div>

                {/* Logout */}
                <button
                  onClick={logout}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                {/* Mobile menu toggle */}
                <button
                  onClick={() => setMobileOpen(!mobileOpen)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200 lg:hidden"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Search overlay modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]" onClick={() => setSearchOpen(false)}>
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

      {/* Mobile slide-in menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-slate-950/95 backdrop-blur-xl border-l border-white/10 shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            {/* Mobile header */}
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

            {/* Mobile nav items */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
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

            {/* Mobile footer */}
            <div className="p-3 border-t border-white/5">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spacer for fixed navbar */}
      <div className="h-20" />
    </>
  );
}
