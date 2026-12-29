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
  const [notificaciones, setNotificaciones] = useState({
    ordenesPendientes: 0,
    rmaEnTramite: 0,
    cobranzaVencidas: 0,
  });
  const [loadingNotif, setLoadingNotif] = useState(true);
  const dropdownRef = useRef(null);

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
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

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
    const colors = ['bg-blue-600', 'bg-purple-600', 'bg-pink-600', 'bg-indigo-600', 'bg-emerald-600'];
    const hash = user.nombre.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/70 backdrop-blur-xl border-b border-white/10 shadow-2xl">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-300">
                COMSOFT
              </span>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <button
                  onClick={() => setSearchOpen(!searchOpen)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  title="Buscar (Ctrl+K)"
                >
                  <Search className="w-4 h-4" />
                </button>
                {searchOpen && (
                  <form onSubmit={handleSearch} className="mt-1 w-full">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
                      placeholder="Buscar órdenes, clientes, IMEI…"
                      className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 pl-10 py-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all backdrop-blur-sm"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                      >
                        <Search className="w-3 h-3" />
                      </button>
                    )}
                  </form>
                )}
              </div>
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
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                            : 'text-slate-300 hover:text-white hover:bg-white/5 hover:border-white/10 border border-transparent'
                        }`
                      }
                    >
                      <ActiveIcon className="w-4 h-4" />
                      {modulo.label}
                    </NavLink>
                  );
                }

                return (
                  <div key={modulo.id} className="relative group">
                    <button
                      onClick={(e) => toggleDropdown(modulo.id, e)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive || isOpen
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                          : 'text-slate-300 hover:text-white hover:bg-white/5 hover:border-white/10 border border-transparent'
                      }`}
                    >
                      <ActiveIcon className="w-4 h-4" />
                      {modulo.label}
                      <ChevronRight
                        className={`w-3 h-3 ml-1 transition-transform duration-200 ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div
                        ref={dropdownRef}
                        className="absolute z-50 left-1/2 -translate-x-1/2 top-full mt-3 w-[340px] bg-slate-900/90 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl p-2 animate-in fade-in slide-in-from-top-2 duration-200"
                      >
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
                                end={false}
                                className={({ isActive: navActive }) =>
                                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                                    navActive || itemActive
                                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20 shadow-sm shadow-blue-900/20'
                                      : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                                  }`
                                }
                              >
                                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-800/50 text-slate-500 shrink-0">
                                  <ItemIcon className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium text-slate-100 truncate">
                                      {item.label}
                                    </span>
                                    {item.badge && notifBadgeCount(getBadgeField(item.badge))}
                                    {itemActive && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                    )}
                                  </div>
                                  <span className="text-xs text-slate-500 truncate">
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

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors md:hidden"
                title="Buscar (Ctrl+K)"
              >
                <Search className="w-5 h-5" />
              </button>

              <button
                onClick={() => {}}
                className={`relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors`}
                title="Notificaciones"
              >
                <Bell className="w-5 h-5" />
                {totalNotif > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-[10px] w-[10px] items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white border border-slate-900 shadow-lg">
                    {totalNotif > 9 ? '9+' : totalNotif}
                  </span>
                )}
              </button>

              <button
                onClick={logout}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Cerrar sesión"
              >
                <LogOut className="w-5 h-5" />
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors md:hidden"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

            <div className="hidden md:flex flex-col items-end text-right gap-1">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/30" />
                <span className="text-xs font-medium text-slate-400 uppercase tracking-tighter">En línea</span>
              </div>
              <span className="text-sm font-semibold text-slate-200">{user.nombre}</span>
              <button className="flex items-center gap-2 text-xs font-semibold uppercase tracking-tighter px-3 py-1.5 rounded-xl border border-white/10 bg-white/5 text-blue-400 shadow-lg shadow-blue-900/20 hover:text-white hover:border-blue-500/30 transition-colors group">
                <div className="w-6 h-6 rounded-xl flex items-center justify-center text-[10px] font-bold group-hover:scale-110 transition-transform">
                  {iniciales}
                </div>
                <span>{roleLabels[user.rol] || user.rol}</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/98 backdrop-blur-md" onClick={() => setMobileOpen(false)}>
          <div className="absolute top-0 right-0 p-4 z-[61]">
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
          <div className="container mx-auto px-4 py-10 max-w-xl">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-300">
                  COMSOFT
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold shadow-lg ${initialsColor()}`}>
                  {iniciales}
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-100 block">{user.nombre}</span>
                  <span className="text-xs font-medium uppercase tracking-tighter px-2 py-0.5 rounded-md border border-white/10 bg-white/5 text-blue-400">
                    {roleLabels[user.rol] || user.rol}
                  </span>
                </div>
              </div>
            </div>

            {totalNotif > 0 && (
              <div className="mb-8 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-[10px] font-bold text-rose-400 uppercase tracking-tighter block mb-2">
                  Notificaciones pendientes
                </span>
                <div className="space-y-2 text-sm">
                  {notificaciones.ordenesPendientes > 0 && (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-300">Órdenes pendientes</span>
                      <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.ordenesPendientes}</span>
                    </div>
                  )}
                  {notificaciones.rmaEnTramite > 0 && (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-300">RMA en trámite</span>
                      <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.rmaEnTramite}</span>
                    </div>
                  )}
                  {notificaciones.cobranzaVencidas > 0 && (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-300">Cobranza vencida</span>
                      <span className="bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold">{notificaciones.cobranzaVencidas}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1">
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
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                            : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                        }`
                      }
                    >
                      <ActiveIcon className="w-4 h-4" />
                      {modulo.label}
                    </NavLink>
                  );
                }

                return (
                  <div key={modulo.id} className="border border-white/5 rounded-2xl overflow-hidden mb-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleDropdown(modulo.id, e);
                      }}
                      className="flex items-center justify-between w-full px-4 py-3 text-left bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <ActiveIcon className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                        <span className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
                          {modulo.label}
                        </span>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                      />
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
                                  `flex items-center gap-3 px-6 py-2.5 text-left text-xs font-medium transition-all duration-200 ${
                                    navActive || itemActive
                                      ? 'bg-blue-600/20 text-blue-400 border-r-2 border-blue-500'
                                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                                  }`
                                }
                              >
                                <ItemIcon className="w-3 h-3" />
                                {item.label}
                                {item.badge && <span className="ml-auto text-[10px]">{badgeStyle(item.badgeVariant)}</span>}
                              </NavLink>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-10 pt-6 border-t border-white/10">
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
    </>
  );
}

function getBadgeField(badgeLabel) {
  const map = {
    Pendientes: 'ordenesPendientes',
    Vencidos: 'ordenesPendientes',
    'En trámite': 'rmaEnTramite',
    Vencidas: 'cobranzaVencidas',
  };
  return map[badgeLabel] || 'ordenesPendientes';
}
