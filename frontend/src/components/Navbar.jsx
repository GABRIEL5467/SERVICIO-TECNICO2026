import { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';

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

const isModuleActive = (pathname, paths) =>
  paths.some((p) => pathname === p || pathname.startsWith(p + '/'));

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const dropdownRef = useRef(null);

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

  if (!user) return null;

  const activeModule = MODULOS.find((m) => {
    if (m.path) return location.pathname === m.path;
    return isModuleActive(location.pathname, m.paths);
  });

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <img
              src={theme === 'dark' ? '/logo2.webp' : '/logo.webp'}
              alt="Soporte COMSOFT"
              className="w-40 h-auto"
            />
          </div>

          <div className="hidden md:flex items-center gap-1">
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
                      `flex items-center gap-2 px-2.5 py-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors ${
                        navActive || isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800'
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
                    className={`flex items-center gap-2 px-2.5 py-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors ${
                      isActive || isOpen
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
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
                      className="absolute z-50 left-1/2 -translate-x-1/2 top-full mt-1.5 w-[290px] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-2"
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
                                `flex items-center gap-3 px-2.5 py-2 whitespace-nowrap.5 rounded-lg text-sm transition-colors ${
                                  navActive || itemActive
                                    ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                                }`
                              }
                            >
                              <div className="flex items-center justify-center w-7 h-7 rounded-md bg-slate-800/80 text-slate-400 shrink-0">
                                <ItemIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-slate-100 truncate">
                                    {item.label}
                                  </span>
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

          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end text-right">
              <span className="text-sm font-semibold text-slate-200">{user.nombre}</span>
              <span className="text-xs font-medium uppercase tracking-tighter px-2 py-0.5 rounded-md border border-slate-700 bg-slate-800 text-blue-400">
                {roleLabels[user.rol] || user.rol}
              </span>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 shadow-2xl z-50">
          <div className="px-4 py-4 space-y-3">
            {MODULOS.filter((m) => m.roles.includes(user.rol)).map((modulo) => {
              const ActiveIcon = modulo.Icon;
              const isOpen = openDropdown === modulo.id;

              if (!modulo.dropdown) {
                return (
                  <NavLink
                    key={modulo.id}
                    to={modulo.path}
                    end={modulo.path === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }`
                    }
                  >
                    <ActiveIcon className="w-4 h-4" />
                    {modulo.label}
                  </NavLink>
                );
              }

              return (
                <div key={modulo.id} className="border border-slate-800 rounded-lg overflow-hidden">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown(modulo.id, e);
                    }}
                    className="flex items-center justify-between w-full px-4 py-3 text-left bg-slate-800/50 hover:bg-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <ActiveIcon className="w-4 h-4" />
                      <span className="text-sm font-medium text-slate-200">{modulo.label}</span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="bg-slate-900/50 border-t border-slate-800 py-2">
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
                                `flex items-center gap-3 px-6 py-2.5 text-left text-xs font-medium transition-colors ${
                                  navActive || itemActive
                                    ? 'bg-blue-600/30 text-blue-400'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                                }`
                              }
                            >
                              <ItemIcon className="w-3 h-3" />
                              {item.label}
                            </NavLink>
                          );
                        })}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
