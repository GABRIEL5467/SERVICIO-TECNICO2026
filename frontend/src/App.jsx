import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useToast } from './components/ui/Toast';
import Login from './pages/Login';
import ConsultaOrdenPublicaPage from './pages/publico/ConsultaOrdenPublicaPage';
import Dashboard from './pages/Dashboard';
import Ordenes from './pages/Ordenes';
import Clientes from './pages/Clientes';
import Repuestos from './pages/Repuestos';
import EscanerFacturaProveedor from './components/ia/EscanerFacturaProveedor';
import PuntoVentaPos from './components/facturacion/PuntoVentaPos';
import HistorialFacturasVenta from './components/facturacion/HistorialFacturasVenta';
import CuentasPorCobrarPage from './components/facturacion/CuentasPorCobrarPage';
import GastosPage from './pages/GastosPage';
import Proformas from './pages/Proformas';
import GarantiasPage from './pages/GarantiasPage';
import KardexPage from './pages/KardexPage';
import PlanCuentasPage from './pages/PlanCuentasPage';
import AsientosContablesPage from './components/contabilidad/AsientosContablesPage';
import ReportesFinancierosPage from './components/contabilidad/ReportesFinancierosPage';
import NominaPage from './components/contabilidad/NominaPage';
import RetencionesPage from './components/contabilidad/RetencionesPage';
import CobrosPagosPage from './components/contabilidad/CobrosPagosPage';
import CierresPeriodoPage from './components/contabilidad/CierresPeriodoPage';
import NotasCreditoPage from './components/contabilidad/NotasCreditoPage';
import RolPagoVistaPreviaPage from './components/contabilidad/RolPagoVistaPreviaPage';
import MantenimientoPreventivoPage from './pages/MantenimientoPreventivoPage';
import GarantiasProveedorPage from './components/inventario/GarantiasProveedorPage';
import Usuarios from './pages/Usuarios';
import ConfiguracionEmpresa from './components/admin/ConfiguracionEmpresaPage';
import NuevaFacturaPage from './components/ventas/NuevaFacturaPage';
import Reportes from './pages/Reportes';
import PredictorComprasCard from './components/ia/PredictorComprasCard';
import AnalistaNegocioChat from './components/ia/AnalistaNegocioChat';
import Tools from './pages/Tools';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import CierresCajaPage from './pages/CierresCajaPage';
import React, { useEffect } from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return <div className="p-6 bg-slate-50 dark:bg-slate-950 min-h-screen pt-3 pb-6 text-rose-700 dark:text-rose-400">{String(this.state.error || 'Error de renderizado')}</div>;
    }
    return this.props.children;
  }
}

function AuthExpiredHandler() {
  const { logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => {
      logout();
      addToast({
        title: 'Sesion expirada',
        description: 'Tu sesion ha expirado. Por favor inicia sesion de nuevo.',
        variant: 'warning',
      });
      navigate('/login', { replace: true });
    };
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, [logout, addToast, navigate]);

  return null;
}

function App() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const conMenu = Boolean(user);

  return (
    <div className="min-h-screen bg-background">
      <AuthExpiredHandler />
      {conMenu && <Navbar />}
      <main className={conMenu ? 'mx-auto w-full pl-[280px] pt-3 px-5 pb-6 bg-[#f4f6f8] text-slate-900 dark:bg-slate-950 dark:text-slate-100 print:p-0 print:m-0 print:w-full print:max-w-none' : 'px-5 pb-6'}>
        <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/consulta-orden" element={<ConsultaOrdenPublicaPage />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/ordenes" element={<ProtectedRoute><Ordenes /></ProtectedRoute>} />
          <Route path="/clientes" element={<ProtectedRoute><Clientes /></ProtectedRoute>} />
          <Route path="/repuestos" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><Repuestos /></ProtectedRole>} />
          <Route path="/escaner-factura" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><EscanerFacturaProveedor /></ProtectedRole>} />
          <Route path="/pos" element={<ProtectedRoute><PuntoVentaPos /></ProtectedRoute>} />
          <Route path="/facturas" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><HistorialFacturasVenta /></ProtectedRole>} />
          <Route path="/facturas/nueva" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><NuevaFacturaPage /></ProtectedRole>} />
          <Route path="/cuentas-por-cobrar" element={<ProtectedRole roles={['ADMIN', 'RECEPCION', 'TECNICO']}><CuentasPorCobrarPage /></ProtectedRole>} />
          <Route path="/cobro-ia" element={<ProtectedRole roles={['ADMIN', 'RECEPCION', 'TECNICO']}><CuentasPorCobrarPage /></ProtectedRole>} />
          <Route path="/cierres-caja" element={<ProtectedRole roles={['ADMIN', 'RECEPCION', 'TECNICO']}><CierresCajaPage /></ProtectedRole>} />
          <Route path="/gastos" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><GastosPage /></ProtectedRole>} />
          <Route path="/proformas" element={<ProtectedRoute><Proformas /></ProtectedRoute>} />
          <Route path="/garantias" element={<ProtectedRoute><GarantiasPage /></ProtectedRoute>} />
          <Route path="/mantenimiento-preventivo" element={<ProtectedRoute><MantenimientoPreventivoPage /></ProtectedRoute>} />
          <Route path="/kardex" element={<ProtectedRoute><KardexPage /></ProtectedRoute>} />
          <Route path="/contabilidad/plan-cuentas" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><PlanCuentasPage /></ProtectedRole>} />
          <Route path="/contabilidad/asientos" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><AsientosContablesPage /></ProtectedRole>} />
          <Route path="/contabilidad/reportes-financieros" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><ReportesFinancierosPage /></ProtectedRole>} />
          <Route path="/contabilidad/retenciones" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><RetencionesPage /></ProtectedRole>} />
          <Route path="/contabilidad/nomina" element={<ProtectedRole roles={['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION']}><NominaPage /></ProtectedRole>} />
          <Route path="/tesoreria/movimientos" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><CobrosPagosPage /></ProtectedRole>} />
          <Route path="/contabilidad/cierres-periodo" element={<ProtectedRole roles={['ADMIN', 'ADMINISTRADOR', 'CONTADOR']}><CierresPeriodoPage /></ProtectedRole>} />
          <Route path="/contabilidad/notas-credito" element={<ProtectedRole roles={['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION']}><NotasCreditoPage /></ProtectedRole>} />
          <Route path="/contabilidad/nomina/rol/:id" element={<ProtectedRole roles={['ADMIN', 'ADMINISTRADOR', 'CONTADOR', 'RECEPCION']}><RolPagoVistaPreviaPage /></ProtectedRole>} />
          <Route path="/garantias-proveedor" element={<ProtectedRoute><GarantiasProveedorPage /></ProtectedRoute>} />
          <Route path="/usuarios" element={<ProtectedRole roles={['ADMIN']}><Usuarios /></ProtectedRole>} />
          <Route path="/configuracion-empresa" element={<ProtectedRole roles={['ADMIN']}><ConfiguracionEmpresa /></ProtectedRole>} />
          <Route path="/reportes" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><Reportes /></ProtectedRole>} />
          <Route path="/comisiones-tecnicos" element={<ProtectedRole roles={['ADMIN', 'ADMINISTRADOR']}><Reportes /></ProtectedRole>} />
          <Route path="/analista-negocio" element={<ProtectedRole roles={['ADMIN']}><AnalistaNegocioChat /></ProtectedRole>} />
          <Route path="/predictor-compras" element={<ProtectedRole roles={['ADMIN']}><PredictorComprasCard /></ProtectedRole>} />
          <Route path="/herramientas" element={<ProtectedRole roles={['ADMIN']}><Tools /></ProtectedRole>} />
        </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}
function ProtectedRole({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  if (!user || !roles.includes(user.rol)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default App;
