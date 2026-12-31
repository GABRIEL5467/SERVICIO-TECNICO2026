import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { reportesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import AnalistaNegocioChat from '../components/ia/AnalistaNegocioChat';
import ComisionesTecnicosTab from '../components/reportes/ComisionesTecnicosTab';
import {
  LayoutDashboard, FileText, Box, Truck, CreditCard, Clock, CheckCircle, DollarSign,
  Activity, Users, Calendar, BarChart3, PieChart, TrendingUp, AlertTriangle,
} from 'lucide-react';

const estadoColors = {
  INGRESADA: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  EN_PROCESO: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  TERMINADA: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  ENTREGADA: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', dot: 'bg-indigo-500' },
  ANULADA: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-500' },
  BORRADOR: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-500' },
  ENVIADA: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  APROBADA: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  RECHAZADA: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
};

const estadoLabels = {
  INGRESADA: 'Ingresado',
  EN_PROCESO: 'En Proceso',
  TERMINADA: 'Terminada',
  ENTREGADA: 'Entregada',
  ANULADA: 'Anulada',
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
};

function formatMoney(value) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function EstadoBadge({ estado }) {
  const c = estadoColors[estado] || estadoColors.BORRADOR;
  return (
    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${c.bg} ${c.text} ${c.border}`}>
      {estadoLabels[estado] || estado}
    </span>
  );
}

function BarChart({ data, height = 140, color = 'primary' }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.cantidad));
  const colorMap = {
    INGRESADA: '#F59E0B',
    EN_PROCESO: '#3B82F6',
    TERMINADA: '#10B981',
    ENTREGADA: '#6366F1',
    ANULADA: '#6B7280',
    BORRADOR: '#6B7280',
    ENVIADA: '#3B82F6',
    APROBADA: '#10B981',
    RECHAZADA: '#EF4444',
  };

  return (
    <div className="w-full h-[120px] flex items-end gap-2 px-2 pb-8">
      {data.map((d, i) => {
        const barHeight = max === 0 ? 0 : ((d.cantidad / max) * 70);
        const label = estadoLabels[d.estado] || d.estado;
        const barColor = colorMap[d.estado] || '#6B7280';
        return (
          <div key={d.estado} className="flex flex-col items-center gap-1">
            <div className="w-[24px] rounded-t-sm transition-all duration-500" style={{ backgroundColor: barColor, height: `${barHeight}px` }} />
            <span className="text-[10px] text-muted-foreground font-medium">{d.cantidad}</span>
            <span className="text-[10px] text-muted-foreground/60 truncate w-[24px]">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function DonutChart({ data, width = 140, height = 140 }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  if (!data || data.length === 0) return null;
  const total = data.reduce((sum, d) => sum + d.cantidad, 0);
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'];
  let startAngle = 0;

  const slices = data.map((d, i) => {
    const sliceAngle = (d.cantidad / total) * 360;
    const endAngle = startAngle + sliceAngle;
    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (endAngle - 90) * (Math.PI / 180);
    const x1 = width / 2 + (width / 2 - 20) * Math.cos(startRad);
    const y1 = height / 2 + (height / 2 - 20) * Math.sin(startRad);
    const x2 = width / 2 + (width / 2 - 20) * Math.cos(endRad);
    const y2 = height / 2 + (height / 2 - 20) * Math.sin(endRad);
    const largeArc = sliceAngle > 180 ? 1 : 0;
    const dPath = `M ${width / 2} ${height / 2} L ${x1} ${y1} A ${width / 2 - 20} ${width / 2 - 20} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    startAngle = endAngle;
    return <path key={d.estado} d={dPath} fill={colors[i % colors.length]} />;
  });

  const cx = width / 2;
  const cy = height / 2;
  const innerRadius = (width / 2 - 20) * 0.5;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
      <defs>
        <radialGradient id="donut-gradient" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor={isDark ? '#0F172A' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isDark ? '#1E293B' : '#F1F5F9'} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={width / 2 - 10} fill="url(#donut-gradient)" />
      <circle cx={cx} cy={cy} r={innerRadius} fill="url(#donut-gradient)" />
      {slices}
      <text x={cx} y={cy + 5} textAnchor="middle" fontSize="14" fontWeight="bold" className={isDark ? 'fill-white' : 'fill-slate-900'}>{total}</text>
      <text x={cx} y={cy + 22} textAnchor="middle" fontSize="11" className={isDark ? 'fill-slate-400' : 'fill-slate-500'}>Total</text>
    </svg>
  );
}

export default function Reportes() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [reporte, setReporte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() => {
    if (location.pathname === '/comisiones-tecnicos') return 'comisiones';
    if (new URLSearchParams(location.search).get('tab') === 'comisiones') return 'comisiones';
    return 'reportes';
  });

  useEffect(() => {
    cargarReporte();
  }, []);

  useEffect(() => {
    const esComisiones = location.pathname === '/comisiones-tecnicos' || new URLSearchParams(location.search).get('tab') === 'comisiones';
    setActiveTab(esComisiones ? 'comisiones' : 'reportes');
  }, [location.pathname, location.search]);

  const cambiarTab = (tab) => {
    setActiveTab(tab);
    navigate(tab === 'comisiones' ? '/comisiones-tecnicos' : '/reportes', { replace: true });
  };

  const cargarReporte = async () => {
    try {
      const response = await reportesAPI.resumen();
      setReporte(response.data || {});
    } catch (err) {
      addToast({ title: 'Error', description: 'No se pudieron cargar los reportes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center animate-pulse">
            <BarChart3 className="w-5 h-5 text-slate-900 dark:text-white" />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  if (!reporte) return null;

  const totalVentas = reporte.totalVentas || 0;
  const ordenesPorEstado = reporte.ordenesPorEstadoList || [];
  const proformasPorEstado = reporte.proformasPorEstadoList || [];
  const ventasPorMes = reporte.ventasPorMes || [];
  const productosMasUsados = reporte.productosMasUsados || [];
  const ordenesRecientes = reporte.ordenesRecientes || [];
  const proformasRecientes = reporte.proformasRecientes || [];
  const ordenesSinRetirar = reporte.ordenesSinRetirar || [];
  const monthColors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#06B6D4'];
  const rankColors = [
    'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    'bg-pink-500/10 text-pink-600 dark:text-pink-400',
    'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
  ];
  const rankHex = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#06B6D4'];
  const maxUsados = Math.max(...productosMasUsados.map((p) => p.cantidadUsada || 0), 1);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto pt-3 px-5 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <BarChart3 className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Reportes y Estadísticas</h1>
            </div>
            <p className="text-sm text-muted-foreground">Resumen de operaciones del sistema</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button onClick={() => window.location.reload()} className="shadow-lg">
              <Clock className="w-4 h-4" />
              Actualizar
            </Button>
          </div>
        </div>

        {/* Pestañas */}
        <div className="flex gap-1 mb-8 border-b border-border/50 pb-4">
          <button
            onClick={() => cambiarTab('reportes')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'reportes'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            📊 Reportes
          </button>
          {['ADMIN', 'ADMINISTRADOR'].includes(user?.rol) && (
            <button
              onClick={() => cambiarTab('comisiones')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'comisiones'
                  ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              🔧 Comisiones Técnicos
            </button>
          )}
        </div>

        {activeTab === 'analista' ? (
          <div className="lg:col-span-4">
            <AnalistaNegocioChat />
          </div>
        ) : activeTab === 'comisiones' ? (
          <div className="lg:col-span-4">
            <ComisionesTecnicosTab />
          </div>
        ) : (
          <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <Card className="overflow-hidden border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm text-muted-foreground">Total Ordenes</CardTitle>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">{reporte.totalOrdenes || 0}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingUp className="w-3 h-3" />
                <span>{reporte.ordenesActivas || 0} activas</span>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-l-4 border-l-emerald-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm text-muted-foreground">Total Proformas</CardTitle>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">{reporte.totalProformas || 0}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                <span>{reporte.proformasAprobadas || 0} aprobadas</span>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-l-4 border-l-violet-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm text-muted-foreground">Ventas Totales</CardTitle>
              <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">{formatMoney(totalVentas)}</span>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">Proformas aprobadas</div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-l-4 border-l-amber-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm text-muted-foreground">Repuestos Bajo Stock</CardTitle>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">{reporte.repuestosBajoStock || 0}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <AlertTriangle className="w-3 h-3 text-rose-600" />
                <span>{reporte.totalRepuestos || 0} en inventario</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Ordenes por Estado</CardTitle>
              <CardDescription>Distribucion de ordenes segun su estado actual</CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                  <BarChart data={ordenesPorEstado} height={160} />
                </div>
                <div className="w-64 space-y-3">
                  {ordenesPorEstado.map((d) => {
                    const c = estadoColors[d.estado] || estadoColors.BORRADOR;
                    return (
                      <div key={d.estado} className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${c.dot}`}></div>
                        <span className="text-xs text-muted-foreground">{estadoLabels[d.estado] || d.estado}</span>
                        <span className="ml-auto text-xs font-medium text-foreground">{d.cantidad}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Proformas por Estado</CardTitle>
              <CardDescription>Distribucion de proformas segun su estado</CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <div className="flex-1">
                  <DonutChart data={proformasPorEstado} width={140} height={140} />
                </div>
                <div className="w-64 space-y-3">
                  {proformasPorEstado.map((d) => {
                    const c = estadoColors[d.estado] || estadoColors.BORRADOR;
                    return (
                      <div key={d.estado} className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${c.dot}`}></div>
                        <span className="text-xs text-muted-foreground">{estadoLabels[d.estado] || d.estado}</span>
                        <span className="ml-auto text-xs font-medium text-foreground">{d.cantidad}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Ventas por Mes</CardTitle>
              <CardDescription>Ingresos de proformas aprobadas por mes</CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-3">
                {ventasPorMes.length > 0 ? (
                  ventasPorMes.map((v, i) => (
                    <div key={v.mes} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-20">{v.mes}</span>
                      <div className="flex-1 h-2 bg-muted/50 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (v.monto / Math.max(...ventasPorMes.map((x) => x.monto || 0)) || 1)) * 100}%`,
                            background: `linear-gradient(90deg, ${monthColors[i % monthColors.length]}, ${monthColors[i % monthColors.length]}99)`,
                          }}
                        />
                      </div>
                      <span className="text-xs font-medium text-foreground ml-4">{formatMoney(v.monto)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-sm">No hay ventas registradas</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Productos Mas Usados</CardTitle>
              <CardDescription>Repuestos con mayor consumo en ordenes</CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-3">
                {productosMasUsados.length > 0 ? (
                  productosMasUsados.map((p, i) => (
                    <div key={p.nombre} className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full ${rankColors[i % rankColors.length]} flex items-center justify-center text-xs font-bold`}>
                          {i + 1}
                        </span>
                        <span className="text-xs text-foreground">{p.nombre}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{p.cantidadUsada} usos</span>
                      </div>
                      <div className="h-1.5 ml-9 bg-muted/50 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, (p.cantidadUsada / maxUsados) * 100)}%`,
                            backgroundColor: rankHex[i % rankHex.length],
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-sm">No hay datos de productos</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Ordenes Recientes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-hidden rounded-xl border border-input">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 border-b border-border text-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Nro.</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Cliente</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Estado</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-right">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {ordenesRecientes.length > 0 ? (
                      ordenesRecientes.map((o) => (
                        <tr key={o.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">#{o.id}</td>
                          <td className="px-4 py-3 text-foreground">{o.cliente}</td>
                          <td className="px-4 py-3 text-slate-800 dark:text-slate-100"><EstadoBadge estado={o.estado} /></td>
                          <td className="px-4 py-3 text-right text-muted-foreground">{formatDate(o.fecha)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-4 py-8 text-center text-muted-foreground text-sm">No hay ordenes recientes</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold text-foreground">Proformas Recientes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-hidden rounded-xl border border-input">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 border-b border-border text-slate-800 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Numero</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Orden</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Estado</th>
                      <th className="px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wider text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {proformasRecientes.length > 0 ? (
                      proformasRecientes.map((p) => (
                        <tr key={p.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">{p.numero}</td>
                          <td className="px-4 py-3 text-muted-foreground">#{p.ordenId}</td>
                          <td className="px-4 py-3 text-slate-800 dark:text-slate-100"><EstadoBadge estado={p.estado} /></td>
                          <td className="px-4 py-3 text-right font-medium text-foreground">{formatMoney(p.total)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-4 py-8 text-center text-muted-foreground text-sm">No hay proformas recientes</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Ordenes Sin Retirar (mas de 30 dias)
            </CardTitle>
            <CardDescription>Ordenes que no han sido reclamadas despues de 30 dias</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-hidden rounded-xl border border-input">
              <table className="w-full text-left text-sm">
                <thead className="bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900 text-slate-800 dark:text-slate-100">
                  <tr>
                    <th className="px-4 py-3 font-medium text-rose-900 dark:text-rose-300 text-xs uppercase tracking-wider">Nro.</th>
                    <th className="px-4 py-3 font-medium text-rose-900 dark:text-rose-300 text-xs uppercase tracking-wider">Cliente</th>
                    <th className="px-4 py-3 font-medium text-rose-900 dark:text-rose-300 text-xs uppercase tracking-wider">Estado</th>
                    <th className="px-4 py-3 font-medium text-rose-900 dark:text-rose-300 text-xs uppercase tracking-wider">Fecha Creacion</th>
                    <th className="px-4 py-3 font-medium text-rose-900 dark:text-rose-300 text-xs uppercase tracking-wider text-right">Dias</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {ordenesSinRetirar.length > 0 ? (
                    ordenesSinRetirar.map((o) => (
                      <tr key={o.id} className="hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">#{o.id}</td>
                        <td className="px-4 py-3 text-foreground">{o.cliente}</td>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-100"><EstadoBadge estado={o.estado} /></td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(o.fechaCreacion)}</td>
                        <td className="px-4 py-3 text-right font-medium text-rose-700 dark:text-rose-400">{o.diasTranscurridos} dias</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 text-center text-muted-foreground text-sm">No hay ordenes sin retirar</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
      )}
    </div>
  </div>
  );
}
