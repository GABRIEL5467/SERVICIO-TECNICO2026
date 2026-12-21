import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LayoutDashboard, FileText, Box, Truck, Shield, BarChart3, LogOut, User, Menu, X, ChevronRight, Database } from 'lucide-react';

const roleLabels = {
  ADMIN: 'Admin',
  RECEPCION: 'Recepcion',
  TECNICO: 'Tecnico',
};

const menuItems = [
  { path: '/', label: 'Tablero', icon: LayoutDashboard, roles: ['ADMIN', 'RECEPCION', 'TECNICO'] },
  { path: '/ordenes', label: 'Ordenes', icon: FileText, roles: ['ADMIN', 'RECEPCION', 'TECNICO'] },
  { path: '/repuestos', label: 'Inventario', icon: Box, roles: ['ADMIN', 'RECEPCION'] },
  { path: '/proformas', label: 'Proformas', icon: Truck, roles: ['ADMIN', 'RECEPCION'] },
  { path: '/usuarios', label: 'Usuarios', icon: Shield, roles: ['ADMIN'] },
  { path: '/reportes', label: 'Reportes', icon: BarChart3, roles: ['ADMIN', 'RECEPCION'] },
  { path: '/herramientas', label: 'Herramientas', icon: Database, roles: ['ADMIN'] },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex items-center px-3 py-2 rounded-md hover:bg-primary/20 transition-colors"
            >
              <img src={theme === 'dark' ? '/logo2.webp' : '/logo.webp'} alt="Logo" className="w-40 h-auto" />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1">
            {menuItems
              .filter((item) => item.roles.includes(user.rol))
              .map((item) => {
                const CurrentIcon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`
                    }
                  >
                    <CurrentIcon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col items-end text-right">
              <span className="text-sm font-semibold text-foreground">{user.nombre}</span>
              <span className="text-xs font-medium uppercase tracking-tighter px-2 py-0.5 rounded-md border border-border bg-muted text-muted-foreground">
                {roleLabels[user.rol] || user.rol}
              </span>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
              title="Cerrar sesion"
            >
              <LogOut className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-border border-b border-border/50 shadow-soft-lg">
          <div className="px-4 py-4 space-y-2">
            {menuItems
              .filter((item) => item.roles.includes(user.rol))
              .map((item) => {
                const CurrentIcon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`
                    }
                  >
                    <CurrentIcon className="w-4 h-4" />
                    {item.label}
                    <ChevronRight className="ml-auto w-3 h-3 text-muted-foreground" />
                  </NavLink>
                );
              })}
            <div className="pt-4 border-t border-border/50">
              <button
                onClick={() => { setMobileOpen(false); logout(); }}
                className="flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesion
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
