import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Mail, Lock, AlertCircle, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui';
import { Button } from '../components/ui';
import { Input, Label } from '../components/ui';

const quickCredentials = [
  { email: 'admin@taller.local', rol: 'ADMIN', nombre: 'Administrador del Sistema' },
  { email: 'recepcion@taller.local', rol: 'RECEPCION', nombre: 'Recepcion' },
  { email: 'tecnico@taller.local', rol: 'TECNICO', nombre: 'Tecnico' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await authAPI.login({ email, password });
      const userData = { ...response.data, rol: response.data.rol.replace(/^ROLE_/, '') };
      login(userData, response.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Credenciales invalidas');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (cred) => {
    setEmail(cred.email);
    setPassword('admin123');
    handleSubmit(new Event('submit'));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md fade-in duration-500 shadow-soft-lg border border-border p-0">
        <div className="border-b border-border/50 p-6">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src={theme === 'dark' ? '/logo2.webp' : '/logo.webp'} alt="Logo" className="w-48 h-auto rounded-xl" />
          </div>
          <CardTitle className="text-xl font-bold text-foreground text-center mb-1">Iniciar sesion</CardTitle>
          <CardDescription className="text-center text-muted-foreground text-sm">Accede a tu cuenta del sistema</CardDescription>
        </div>
        <CardContent className="space-y-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="-mt-2">
              <Label>Correo electronico</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-base pl-10"
                  placeholder="admin@taller.local"
                />
              </div>
            </div>

            <div>
              <Label>Contrasena</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-base pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="border border-destructive/20 bg-destructive text-destructive-foreground px-4 py-3 rounded-md text-sm flex items-center gap-2 shadow-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 border-2 border-white/30 border-t-primary/60 rounded-full animate-spin"></div>
                  <span>Ingresando...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>Iniciar sesion</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              )}
            </button>
          </form>

          <div className="pt-6 border-t border-border/50">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 text-center">Acceso rapido</h3>
            <div className="grid grid-cols-3 gap-2">
              {quickCredentials.map((cred) => (
                <button
                  key={cred.email}
                  onClick={() => quickLogin(cred)}
                  className="px-3 py-2.5 rounded-md border border-input bg-background text-sm font-medium text-muted-foreground hover:bg-accent hover:text-primary transition-colors"
                >
                  {cred.rol}
                </button>
              ))}
            </div>
            <div className="mt-4 text-center text-xs text-muted-foreground">
              Contrasena para todos: <span className="font-medium text-foreground">admin123</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
