import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  FileText,
  Box,
BarChart3,
  Percent,
  LogOut,
  Menu,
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
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { ordenesAPI, rmaAPI, carteraAPI } from '../services/api';

const roleLabels = {
  ADMIN: 'Administrador',
  RECEPCION: 'Recepcion',
  TECNICO: 'Tecnico',
};

const BADGE_STYLES = {
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
};

const SECTIONS = [
  {
    title: 'GENERAL',
    items: [
      { path: '/', label: 'Tablero', Icon: LayoutDashboard, roles: ['ADMIN', 'RECEPCION', 'TECNICO'] },
    ],
  },
  {
    title: 'OPERACIÓN Y TALLER',
    items: [
      {
        path: '/ordenes',
        label: 'Órdenes de Servicio',
        Icon: FileText,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Pendientes',
        badgeVariant: 'amber',
      },
      {
        path: '/mantenimiento-preventivo',
        label: 'Mantenimiento Preventivo',
        Icon: Calendar,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Vencidos',
        badgeVariant: 'rose',
      },
      {
        path: '/garantias',
        label: 'Garantías / Consulta IMEI',
        Icon: Shield,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/comisiones-tecnicos',
        label: 'Comisiones Técnicos',
        Icon: Percent,
        roles: ['ADMIN', 'ADMINISTRADOR'],
      },
    ],
  },
  {
    title: 'VENTAS Y CAJA',
    items: [
      { path: '/pos', label: 'Punto de Venta (POS)', Icon: Store, roles: ['ADMIN', 'RECEPCION'] },
      {
        path: '/facturas',
        label: 'Facturación / Facturas',
        Icon: Receipt,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/facturas/nueva',
        label: 'Nueva Factura',
        Icon: Receipt,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/contabilidad/notas-credito',
        label: 'Notas de Crédito',
        Icon: Receipt,
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION'],
      },
      { path: '/proformas', label: 'Proformas', Icon: Box, roles: ['ADMIN', 'RECEPCION'] },
      {
        path: '/clientes',
        label: 'Clientes',
        Icon: Users,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
    ],
  },
  {
    title: 'COBRANZA Y TESORERÍA',
    items: [
      {
        path: '/cuentas-por-cobrar',
        label: 'Cuentas por Cobrar',
        Icon: CreditCard,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'Vencidas',
        badgeVariant: 'rose',
      },
      {
        path: '/cierres-caja',
        label: 'Corte de Caja / Cierres',
        Icon: FileText,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/tesoreria/movimientos',
        label: 'Cobros y Pagos',
        Icon: WalletCards,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/gastos',
        label: 'Gastos y Caja Chica',
        Icon: WalletCards,
        roles: ['ADMIN', 'RECEPCION'],
      },
    ],
  },
  {
    title: 'CONTABILIDAD Y NÓMINA',
    items: [
      {
        path: '/contabilidad/asientos',
        label: 'Asientos Contables',
        Icon: FileText,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/contabilidad/plan-cuentas',
        label: 'Plan de Cuentas',
        Icon: FileText,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/contabilidad/retenciones',
        label: 'Retenciones',
        Icon: Receipt,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/contabilidad/reportes-financieros',
        label: 'Reportes Financieros',
        Icon: BarChart3,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/contabilidad/cierres-periodo',
        label: 'Cierres de Período',
        Icon: Calendar,
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR'],
      },
      {
        path: '/contabilidad/nomina',
        label: 'Nómina',
        Icon: WalletCards,
        roles: ['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION'],
      },
    ],
  },
  {
    title: 'INVENTARIO Y COMPRAS',
    items: [
      {
        path: '/repuestos',
        label: 'Inventario / Repuestos',
        Icon: Box,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/escaner-factura',
        label: 'Compras IA',
        Icon: ScanLine,
        roles: ['ADMIN', 'RECEPCION'],
      },
      {
        path: '/kardex',
        label: 'Kardex y Auditoría',
        Icon: Database,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
      {
        path: '/garantias-proveedor',
        label: 'Garantías Proveedor (RMA)',
        Icon: Shield,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
        badge: 'En trámite',
        badgeVariant: 'blue',
      },
    ],
  },
  {
    title: 'REPORTES E IA',
    items: [
      {
        path: '/reportes',
        label: 'Reportes Generales',
        Icon: PieChart,
        roles: ['ADMIN'],
      },
      {
        path: '/reportes',
        label: '🔧 Comisiones Técnicos',
        Icon: Users,
        roles: ['ADMIN'],
        state: { activeTab: 'comisiones' },
      },
      {
        path: '/analista-negocio',
        label: 'Analista IA',
        Icon: Cpu,
        roles: ['ADMIN'],
      },
      {
        path: '/predictor-compras',
        label: 'Predictor Compras IA',
        Icon: Box,
        roles: ['ADMIN'],
      },
    ],
  },
  {
    title: 'ADMINISTRACIÓN',
    items: [
      {
        path: '/usuarios',
        label: 'Usuarios y Roles',
        Icon: Users,
        roles: ['ADMIN'],
      },
      {
        path: '/configuracion-empresa',
        label: 'Configuración Empresa',
        Icon: Settings,
        roles: ['ADMIN'],
      },
      {
        path: '/herramientas',
        label: 'Herramientas',
        Icon: Database,
        roles: ['ADMIN'],
      },
      {
        path: '/consulta-orden',
        label: 'Portal Público',
        Icon: Globe,
        roles: ['ADMIN', 'RECEPCION', 'TECNICO'],
      },
    ],
  },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busquedaMenu, setBusquedaMenu] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState({
    ordenesPendientes: 0,
    rmaEnTramite: 0,
    cobranzaVencidas: 0,
  });
  const [loadingNotif, setLoadingNotif] = useState(true);
  const notifRef = useRef(null);
  const notifRefMobile = useRef(null);

  const normalize = (s) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const visibleSections = useMemo(
    () =>
      SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((item) => item.roles.includes(user.rol)),
      })).filter((section) => section.items.length > 0),
    [user.rol]
  );

  const resultadosMenu = useMemo(() => {
    const q = normalize(busquedaMenu);
    if (!q) return [];
    const out = [];
    visibleSections.forEach((section) => {
      section.items.forEach((item) => {
        if (normalize(`${item.label} ${item.path}`).includes(q)) {
          out.push({ label: item.label, path: item.path, Icon: item.Icon, state: item.state });
        }
      });
    });
    return out;
  }, [busquedaMenu, visibleSections]);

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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!notifOpen) return;
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (notifRefMobile.current && !notifRefMobile.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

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

  const initialsColor = () => {
    const colors = ['from-blue-500 to-indigo-600', 'from-purple-500 to-pink-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-cyan-500 to-blue-600'];
    const source = (user.nombre || 'US').split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[source % colors.length];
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

  const renderItemBadge = (item) => {
    if (!item.badge) return null;
    const count = notificaciones[getBadgeField(item.badge)];
    if (!count) return null;
    const styles = BADGE_STYLES[item.badgeVariant] || BADGE_STYLES.amber;
    return (
      <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${styles}`}>
        {count > 9 ? '9+' : count}
      </span>
    );
  };

  const renderItem = (item) => {
    const active = location.pathname === item.path;
    return (
      <NavLink
        key={`${item.path}-${item.label}`}
        to={item.path}
        state={item.state}
        end={true}
        onClick={() => setMobileOpen(false)}
        className={({ isActive: navActive }) =>
          `group flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-200 ${
            navActive || active
              ? 'border-emerald-500/30 bg-[#132f2b] text-white'
              : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
          }`
        }
      >
        <item.Icon
          className={`h-3.5 w-3.5 shrink-0 ${
            location.pathname === item.path ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'
          }`}
        />
        <span className="flex-1 truncate text-left">{item.label}</span>
        {renderItemBadge(item)}
      </NavLink>
    );
  };

  const renderSections = () =>
    visibleSections.map((section) => (
      <div key={section.title}>
        <div className="px-3 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {section.title}
        </div>
        <div className="space-y-0.5">{section.items.map(renderItem)}</div>
      </div>
    ));

  const totalNotif = notificaciones.ordenesPendientes + notificaciones.rmaEnTramite + notificaciones.cobranzaVencidas;

  const notificationsPanel = (
    <div className="mx-1 mt-1 space-y-1 rounded-lg border border-slate-800 bg-[#0f1d22] p-2 shadow-xl">
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Notificaciones</span>
        <span className="text-[10px] text-slate-500">{totalNotif} pendientes</span>
      </div>
      {notificaciones.ordenesPendientes > 0 && (
        <button
          onClick={() => {
            navigate('/ordenes');
            setNotifOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/5"
        >
          <span className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Órdenes pendientes
          </span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
            {notificaciones.ordenesPendientes}
          </span>
        </button>
      )}
      {notificaciones.rmaEnTramite > 0 && (
        <button
          onClick={() => {
            navigate('/garantias-proveedor');
            setNotifOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/5"
        >
          <span className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" /> RMA en trámite
          </span>
          <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-blue-400">
            {notificaciones.rmaEnTramite}
          </span>
        </button>
      )}
      {notificaciones.cobranzaVencidas > 0 && (
        <button
          onClick={() => {
            navigate('/cuentas-por-cobrar');
            setNotifOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/5"
        >
          <span className="flex items-center gap-2 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Cobranza vencida
          </span>
          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-400">
            {notificaciones.cobranzaVencidas}
          </span>
        </button>
      )}
      {totalNotif === 0 && (
        <div className="px-2 py-1.5 text-center text-[10px] text-slate-500">Sin notificaciones pendientes</div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="absolute right-0 top-0 bottom-0 flex w-80 max-w-[85vw] flex-col bg-[#0b161b] text-slate-300 border-l border-slate-800/80 shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-slate-800/80 p-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${initialsColor()} text-white font-bold`}>
                  {iniciales}
                </div>
                <div>
                  <div className="block text-sm font-semibold text-slate-100">{user.nombre}</div>
                  <div className="text-xs text-slate-500">{roleLabels[user.rol] || user.rol}</div>
                </div>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="sidebar-scroll flex-1 overflow-y-auto px-2 py-1">{renderSections()}</div>
            <div className="shrink-0 border-t border-slate-800/80 px-2 py-2">
              <div className="flex items-center gap-2 px-1 pb-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] text-slate-500">MySQL 8 · COMSOFT v2.0</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg px-1 py-1">
                <div className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${initialsColor()} text-xs font-bold text-white`}>
                  {iniciales}
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0b161b] bg-emerald-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-200">{user.nombre}</div>
                  <div className="text-[10px] text-slate-500">{roleLabels[user.rol] || user.rol}</div>
                </div>
                <button
                  onClick={toggle}
                  title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
              <div ref={notifRefMobile}>
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 ${notifOpen ? 'bg-white/5' : ''}`}
                >
                  <span className="flex items-center gap-2">
                    <Bell className="h-4 w-4" /> Notificaciones
                  </span>
                  {totalNotif > 0 && (
                    <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {totalNotif > 9 ? '9+' : totalNotif}
                    </span>
                  )}
                </button>
                {notifOpen && notificationsPanel}
              </div>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Left sidebar — dark corporate fixed in both themes */}
      <aside className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col overflow-y-auto bg-[#0b161b] text-slate-300 border-r border-slate-800/80 shadow-2xl shadow-black/30 sidebar-scroll print:hidden">
        {/* Header */}
        <div className="shrink-0 border-b border-slate-800/80 px-4 pb-3 pt-4">
          <button onClick={() => navigate('/')} className="flex w-full items-center gap-3 text-left">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 font-bold text-white shadow-lg shadow-emerald-950/40">
              CS
            </div>
            <div className="min-w-0">
              <div className="text-base leading-tight font-bold text-white">COMSOFT</div>
              <div className="text-xs text-slate-400">Servicio Técnico y Contable</div>
            </div>
          </button>
        </div>

        {/* Búsqueda rápida de módulos */}
        <div className="relative shrink-0 px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              autoFocus
              value={busquedaMenu}
              onChange={(e) => setBusquedaMenu(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setBusquedaMenu('');
                  setSearchOpen(false);
                  setMobileOpen(false);
                } else if (e.key === 'Enter' && resultadosMenu.length > 0) {
                  navigate(resultadosMenu[0].path, { state: resultadosMenu[0].state });
                  setBusquedaMenu('');
                  setSearchOpen(false);
                  setMobileOpen(false);
                }
              }}
              placeholder="Buscar"
              className="w-full rounded-lg border border-slate-800 bg-[#122229] py-2 pl-8 pr-7 text-xs text-slate-200 placeholder-slate-500 outline-none transition-all focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            />
            {busquedaMenu.trim() !== '' && (
              <button
                onClick={() => setBusquedaMenu('')}
                className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-white/10 hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          {busquedaMenu.trim() !== '' && (
            <div className="sidebar-scroll z-[60] mt-2 max-h-60 overflow-y-auto rounded-lg border border-slate-800 bg-[#0f1d22] shadow-xl">
              {resultadosMenu.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-500">No se encontraron módulos</div>
              ) : (
                resultadosMenu.map((item) => (
                  <button
                    key={`${item.path}-${item.label}`}
                    onClick={() => {
                      navigate(item.path, { state: item.state });
                      setBusquedaMenu('');
                      setSearchOpen(false);
                      setMobileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <item.Icon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span className="font-medium">{item.label}</span>
                    <span className="ml-auto truncate text-[10px] text-slate-500">{item.path}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Navegación por secciones */}
        <nav className="sidebar-scroll flex-1 space-y-0.5 px-2 py-1">{renderSections()}</nav>

        {/* Pie */}
        <div className="shrink-0 border-t border-slate-800/80 px-2 py-2">
          <div className="flex items-center gap-2 px-1 pb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[10px] text-slate-500">MySQL 8 · COMSOFT v2.0</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg px-1 py-1">
            <div className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${initialsColor()} text-xs font-bold text-white`}>
              {iniciales}
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0b161b] bg-emerald-500" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-200">{user.nombre}</div>
              <div className="text-[10px] text-slate-500">{roleLabels[user.rol] || user.rol}</div>
            </div>
            <button
              onClick={toggle}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <div ref={notifRef}>
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 ${notifOpen ? 'bg-white/5' : ''}`}
            >
              <span className="flex items-center gap-2">
                <Bell className="h-4 w-4" /> Notificaciones
              </span>
              {totalNotif > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {totalNotif > 9 ? '9+' : totalNotif}
                </span>
              )}
            </button>
            {notifOpen && notificationsPanel}
          </div>
          <button
            onClick={logout}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Search overlay modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] lg:hidden" onClick={() => setSearchOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-xl mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white dark:bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
              <form onSubmit={handleSearch} className="flex items-center">
                <Search className="w-5 h-5 text-slate-600 dark:text-slate-400 ml-4 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
                  placeholder="Buscar órdenes, clientes, IMEI…"
                  className="w-full bg-transparent px-4 py-4 text-lg text-slate-900 dark:text-slate-100 placeholder-slate-500 outline-none"
                  autoFocus
                />
                <kbd className="hidden sm:block mr-4 px-2 py-1 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  ESC
                </kbd>
              </form>
              {searchQuery && (
                <div className="border-t border-white/5 px-4 py-3">
                  <p className="text-xs text-slate-500">
                    Presiona <span className="text-slate-600 dark:text-slate-300 font-medium">Enter</span> para buscar en órdenes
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
        className="fixed left-4 top-4 z-[60] lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white hover:bg-white/5 transition-all duration-200 print:hidden"
        aria-label="Abrir menú"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </>
  );
}