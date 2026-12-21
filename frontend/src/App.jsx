import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Ordenes from './pages/Ordenes';
import Repuestos from './pages/Repuestos';
import Proformas from './pages/Proformas';
import Usuarios from './pages/Usuarios';
import Reportes from './pages/Reportes';
import Tools from './pages/Tools';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-6">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/ordenes" element={<ProtectedRoute><Ordenes /></ProtectedRoute>} />
          <Route path="/repuestos" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><Repuestos /></ProtectedRole>} />
          <Route path="/proformas" element={<ProtectedRoute><Proformas /></ProtectedRoute>} />
          <Route path="/usuarios" element={<ProtectedRole roles={['ADMIN']}><Usuarios /></ProtectedRole>} />
          <Route path="/reportes" element={<ProtectedRole roles={['ADMIN', 'RECEPCION']}><Reportes /></ProtectedRole>} />
          <Route path="/herramientas" element={<ProtectedRole roles={['ADMIN']}><Tools /></ProtectedRole>} />
        </Routes>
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
