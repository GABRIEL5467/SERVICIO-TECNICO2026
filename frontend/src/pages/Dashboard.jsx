import { useState, useEffect, useRef } from 'react';
import { dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button } from '../components/ui';
import AnalistaNegocioChat from '../components/ia/AnalistaNegocioChat';
import {
  LayoutDashboard, FileText, Box, Truck, CreditCard, Clock, CheckCircle, DollarSign,
  Activity, Users, Calendar, ArrowRight, Zap, RefreshCw, TrendingUp, ShieldCheck, Sun, Moon,
} from 'lucide-react';

const estadoColors = {
  INGRESADA: { bg: 'bg-amber-50 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800', dot: 'bg-amber-500' },
  EN_PROCESO: { bg: 'bg-blue-50 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800', dot: 'bg-blue-500' },
  TERMINADA: { bg: 'bg-emerald-50 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800', dot: 'bg-emerald-500' },
  ENTREGADA: { bg: 'bg-indigo-50 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800', dot: 'bg-indigo-500' },
  ANULADA: { bg: 'bg-slate-50 dark:bg-slate-800/50 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300 dark:text-slate-400', border: 'border-slate-200 dark:border-slate-700', dot: 'bg-slate-50 dark:bg-slate-800/500' },
};

const statIconColors = {
  ordenes: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700',
  activas: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800',
  terminadas: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800',
  repuestos: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800',
  proformas: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800',
  ventas: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800',
  ingresos: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800',
  aprobadas: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700',
  usuarios: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800',
};

function formatMoney(value) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat('es-CO').format(value || 0);
}

function StatCard({ label, value, icon: Icon, trend, trendPositive = true, iconColor, prefix = '', isMoney = false, accentClass = 'border-l-primary' }) {
  const displayValue = isMoney ? formatMoney(value) : (prefix ? prefix + formatNumber(value) : formatNumber(value));

  return (
    <Card className={`relative overflow-hidden p-4 border-l-4 ${accentClass} border border-border/50 bg-white dark:bg-slate-900 shadow-sm transition-all hover:shadow-md`}>
      <div className="absolute top-0 right-0 w-16 h-16 rounded-full bg-primary/10 blur-md" />
      <div className="relative z-10 flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-sm border ${iconColor}`}>
          <Icon className="w-5 h-5 text-current" />
        </div>
        <Badge variant="outline" className="text-[10px] px-2 py-0.5">
          {trendPositive ? '+' : '-'}
        </Badge>
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <div className="flex items-baseline gap-1 mb-1">
        <span className="text-2xl font-bold text-slate-900 dark:text-slate-900 dark:text-white">{displayValue}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className={`text-[10px] font-semibold ${trendPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
          {trendPositive ? '▲' : '▼'}
        </span>
        <span className={`text-[10px] font-medium ${trendPositive ? 'text-emerald-600' : 'text-rose-600'}`}>{trend}</span>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await dashboardAPI.stats();
        setStats(res.data);
      } catch (err) {
        console.error('Error cargando estadisticas:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await dashboardAPI.stats();
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading && !mountedRef.current) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl animate-pulse" />
            <div className="animate-spin rounded-full h-12 w-12 border-b-3 border-primary"></div>
          </div>
          <p className="text-sm text-muted-foreground font-medium">Cargando tablero...</p>
        </div>
      </div>
    );
  }

  mountedRef.current = true;

  const ordenesPorEstado = stats?.ordenesPorEstado || {};
  const ordenesRecientes = stats?.ordenesRecientes || [];
  const proformasRecientes = stats?.proformasRecientes || [];

  const monthlyRevenue = stats?.monthlyRevenue || [0, 0, 0, 0, 0, 0];
  const monthLabels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const ahora = new Date();
  const labels = monthlyRevenue.map((_, i) => {
    const mes = ahora.getMonth() - (monthlyRevenue.length - 1 - i);
    const m = mes >= 0 ? mes : mes + 12;
    return monthLabels[m];
  });

  const totalVentas = stats?.totalVentas || 0;
  const totalIngresosPeriodo = stats?.totalIngresosPeriodo || 0;
  const monthlyTotal = totalIngresosPeriodo || monthlyRevenue.reduce((a, b) => a + b, 0);
  const barColors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#06B6D4'];

  const estadoItems = Object.entries(ordenesPorEstado)
    .map(([estado, count]) => ({
      estado,
      count: Number(count),
      color: estadoColors[estado] || estadoColors.ANULADA,
    }))
    .sort((a, b) => b.count - a.count);

  const totalOrdenesPorEstado = estadoItems.reduce((a, b) => a + b.count, 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16]">
      <div className="relative container mx-auto pt-3 px-5 pb-6">
        <header className="mb-6">
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-primary to-primary/40 -z-10 rounded-2xl blur-md" />
            <div className="relative flex items-center gap-3 mb-2">
              <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm border border-primary/20">
                <LayoutDashboard className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-900 dark:text-white tracking-tight">Tablero de Control</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Bienvenido de vuelta, {user?.nombre || 'Usuario'} &middot; {new Date().toLocaleDateString('es-CO', { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-primary/30 bg-white dark:bg-slate-900 text-primary font-medium text-sm shadow-sm hover:bg-primary hover:text-slate-900 dark:text-white transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
              <button
                onClick={toggle}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-medium text-sm shadow-sm hover:bg-slate-50 dark:bg-slate-800/50 transition-colors"
                title={`Cambiar a ${theme === 'light' ? 'oscuro' : 'claro'}`}
              >
                {theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {theme === 'light' ? 'Oscuro' : 'Claro'}
                </span>
              </button>
              <Button variant="default" className="shadow-lg" onClick={() => navigate('/ordenes')}>
                <FileText className="w-3 h-3" />
                Nueva Orden
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Órdenes por Estado */}
          <Card className="lg:col-span-7 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0d1424] rounded-2xl shadow-sm p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 h-full w-1 bg-gradient-to-b from-blue-500 to-blue-900" />
            <CardHeader className="flex items-center justify-between mb-0 pb-0 border-b border-slate-200 dark:border-slate-800/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
                  <Activity className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-800 dark:text-slate-200 tracking-tight">Órdenes por Estado</CardTitle>
                  <CardDescription className="text-xs text-slate-500 dark:text-slate-400">Ultimo mes</CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] px-2.5 py-0.5 border-blue-500/30 text-blue-400 bg-blue-500/15 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-blue-400" />
                Tiempo real
              </Badge>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex flex-col lg:flex-row lg:items-start gap-8">
                <div className="w-full lg:w-48 flex flex-col items-center justify-center space-y-4">
                  <div className="relative w-24 h-24">
                    <svg className="w-24 h-24" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="38" stroke="#334155" strokeWidth="8" fill="none" />
                      {estadoItems.length > 0 ? (
                        estadoItems.map((item, i) => {
                          const total = totalOrdenesPorEstado || 1;
                          const pct = item.count / total;
                          const startAngle = -90 + (estadoItems.slice(0, i).reduce((sum, x) => sum + x.count, 0) / total) * 360;
                          const endAngle = startAngle + pct * 360;
                          const startRad = (startAngle * Math.PI) / 180;
                          const endRad = (endAngle * Math.PI) / 180;
                          const largeArc = pct > 0.5 ? 1 : 0;
                          const x1 = 50 + 38 * Math.cos(startRad);
                          const y1 = 50 + 38 * Math.sin(startRad);
                          const x2 = 50 + 38 * Math.cos(endRad);
                          const y2 = 50 + 38 * Math.sin(endRad);
                          return (
                            <path
                              key={item.estado}
                              d={`M ${x1} ${y1} A 56 56 0 ${largeArc} 1 ${x2} ${y2}`}
                              stroke="#10b981"
                              strokeWidth="8"
                              fill="none"
                              strokeLinecap="round"
                            />
                          );
                        })
                      ) : null}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">TOTAL</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-900 dark:text-white tabular-nums">{totalOrdenesPorEstado}</p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  {estadoItems.length > 0 ? (
                    estadoItems.map((item) => {
                      const total = totalOrdenesPorEstado || 1;
                      const pct = total > 0 ? (item.count / total * 100) : 0;
                      return (
                        <div key={item.estado} className="flex items-center justify-between group border-b border-slate-200 dark:border-slate-800/50 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${item.color.dot} shadow-sm`}></div>
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{item.estado}</span>
                          </div>
                          <div className="flex items-center gap-2 text-right">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-900 dark:text-white tabular-nums">{item.count}</span>
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-400">{pct.toFixed(0)}%</span>
                          </div>
                          <div className="w-1/3 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full bg-gradient-to-r from-emerald-400 to-teal-400 w-[${pct}%] transition-all duration-700`} />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-10">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
                        <FileText className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-medium uppercase tracking-wider">Sin ordenes registradas</p>
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800/50">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">Progreso</p>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">Completadas: <span className="text-emerald-700 dark:text-emerald-400">{((ordenesPorEstado.TERMINADA || 0) + (ordenesPorEstado.ENTREGADA || 0))}</span> / {totalOrdenesPorEstado}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ingresos Mensuales */}
          <Card className="lg:col-span-5 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0d1424] rounded-2xl shadow-sm p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-1 w-full bg-gradient-to-r from-indigo-500 to-blue-500" />
            <CardHeader className="flex items-center justify-between mb-0 pb-0 border-b border-slate-200 dark:border-slate-800/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-800 dark:text-slate-200 tracking-tight">Ingresos Mensuales</CardTitle>
                  <CardDescription className="text-xs text-slate-500 dark:text-slate-400">Ultimo semestre</CardDescription>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-900 dark:text-white tabular-nums">{formatMoney(monthlyTotal)}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Total periodo</p>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex items-end gap-1 h-32">
                {monthlyRevenue.length === 0 || monthlyRevenue.every(v => v === 0) ? (
                  <div className="flex items-center justify-center h-full w-full text-slate-500 dark:text-slate-400 text-sm font-medium">
                    Sin ingresos este semestre
                  </div>
                ) : (
                  monthlyRevenue.map((value, i) => {
                    const max = Math.max(...monthlyRevenue);
                    const pct = max === 0 ? 0 : (value / max) * 100;
                    const monthLabel = labels[i] || '';
                    return (
                      <div key={i} className="flex flex-col items-center gap-2 w-full group">
                        <div className="relative w-full rounded-t-md transition-all duration-500 group-hover:opacity-90" style={{ height: `${Math.max(pct, 3)}%`, background: value > 0 ? 'linear-gradient(to top, #4f46e5, #3b82f6)' : 'bg-slate-100 dark:bg-slate-800/70' }}>
                          {value > 0 && (
                            <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{formatMoney(value)}</span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">{monthLabel}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Activity */}
          <Card className="lg:col-span-2 border-l-4 border-l-primary border border-border/50 bg-white dark:bg-slate-900 shadow-sm p-4">
            <CardHeader className="flex items-center justify-between mb-6 pb-0">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-primary" />
                </div>
                <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-900 dark:text-white">Actividad Reciente</CardTitle>
              </div>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-primary text-primary">
                Ultimo mes
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {ordenesRecientes.length > 0 ? (
                  ordenesRecientes.map((o) => (
                    <div key={o.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-border/50 hover:bg-slate-100 dark:bg-slate-800 transition-colors group">
                      <div className={`w-8 h-8 rounded-full ${estadoColors[o.estado]?.dot} flex-shrink-0 flex items-center justify-center shadow-sm`}>
                        <span className="text-[10px] text-slate-900 dark:text-white font-bold">{o.id.toString().slice(-1)}</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-slate-900 dark:text-slate-900 dark:text-white leading-tight group-hover:text-primary transition-colors">
                          Orden <span className="font-bold text-primary">#{o.id}</span> para <span className="font-medium">{o.cliente}</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 mt-0.5">{o.fechaCreacion?.slice(0, 16) || '-'}</p>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${estadoColors[o.estado]?.bg} ${estadoColors[o.estado]?.text} ${estadoColors[o.estado]?.border}`}>
                        {o.estado}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors" />
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10">
                    <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-6 h-6 text-slate-600 dark:text-slate-400" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 font-medium">Sin actividad reciente</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">Comienza creando tu primera orden de servicio</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Proformas */}
          <Card className="border-l-4 border-l-emerald-500 border border-border/50 bg-white dark:bg-slate-900 shadow-sm p-4">
            <CardHeader className="flex items-center justify-between mb-6 pb-0">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-900 dark:text-white">Proformas Recientes</CardTitle>
              </div>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-primary text-primary">
                Ultimo mes
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="overflow-hidden rounded-lg border border-border/50 bg-slate-50 dark:bg-slate-800/50">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 border-b border-border/50 text-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 uppercase tracking-wider">Numero</th>
                      <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 uppercase tracking-wider">Orden</th>
                      <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 uppercase tracking-wider">Estado</th>
                      <th className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {proformasRecientes.length > 0 ? (
                      proformasRecientes.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-100 dark:bg-slate-800 hover:bg-slate-800 transition-colors group">
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-900 dark:text-white">{p.numero}</td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-slate-600 dark:text-slate-400">#{p.ordenId}</td>
                          <td className="px-4 py-3 text-slate-800 dark:text-slate-100">
                            <Badge variant={p.estado === 'APROBADA' ? 'success' : p.estado === 'RECHAZADA' ? 'destructive' : 'warning'} className="text-[10px] px-2 py-1">
                              {p.estado}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-slate-900 dark:text-slate-900 dark:text-white font-medium text-right">${p.total?.toFixed(2) || '0.00'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-4 py-8 text-center text-slate-600 dark:text-slate-400">
                          No hay proformas registradas
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {user?.rol === 'ADMIN' && (
          <div className="mt-6">
            <AnalistaNegocioChat />
          </div>
        )}
      </div>
    </div>
  );
}
