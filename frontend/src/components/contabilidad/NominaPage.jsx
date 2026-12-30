import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { nominaAPI } from '../../services/api';
import api from '../../services/api';

export default function NominaPage() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [tab, setTab] = useState('roles'); // 'roles' | 'empleados'
  const [roles, setRoles] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [periodoMes, setPeriodoMes] = useState(new Date().toISOString().slice(0, 7));
  const [buscarEmp, setBuscarEmp] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    cedula: '', nombresApellidos: '', cargo: '', fechaIngreso: '', sueldoBase: '482.00',
    acumulaDecimos: true, acumulaFondosReserva: false,
  });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [procesando, setProcesando] = useState(false);

  const fmt = (v) => (Number(v || 0)).toFixed(2);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [rRes, eRes] = await Promise.all([
          nominaAPI.listarRoles(periodoMes, undefined),
          nominaAPI.listarEmpleados(undefined),
        ]);
        setRoles(rRes.data || []);
        setEmpleados(eRes.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [periodoMes]);

  const recargarRoles = async () => {
    try {
      const res = await nominaAPI.listarRoles(periodoMes, undefined);
      setRoles(res.data || []);
    } catch (e) { console.error(e); }
  };

  const recargarEmpleados = async () => {
    try {
      const res = await nominaAPI.listarEmpleados(buscarEmp || undefined);
      setEmpleados(res.data || []);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const t = setTimeout(() => recargarEmpleados(), 300);
    return () => clearTimeout(t);
  }, [buscarEmp]);

  const handleCrearEmpleado = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await nominaAPI.crearEmpleado({
        cedula: form.cedula,
        nombresApellidos: form.nombresApellidos,
        cargo: form.cargo,
        fechaIngreso: form.fechaIngreso || undefined,
        sueldoBase: form.sueldoBase,
        acumulaDecimos: form.acumulaDecimos,
        acumulaFondosReserva: form.acumulaFondosReserva,
      });
      setSaved('Empleado creado exitosamente');
      setFormOpen(false);
      setForm({ cedula: '', nombresApellidos: '', cargo: '', fechaIngreso: '', sueldoBase: '482.00', acumulaDecimos: true, acumulaFondosReserva: false });
      recargarEmpleados();
    } catch (err) {
      setError(err.response && err.response.data && err.response.data.error ? err.response.data.error : 'Error creando empleado');
    }
  };

  const handleProcesarMes = async () => {
    if (!window.confirm(`¿Procesar nómina para todos los empleados activos en ${periodoMes}?`)) return;
    setProcesando(true);
    setError(null);
    try {
      const res = await nominaAPI.procesarMes(periodoMes);
      setSaved(`Nómina procesada: ${res.data.empleadosProcesados} empleados, líquido total $${fmt(res.data.totalLiquidoAPagar)}`);
      recargarRoles();
    } catch (err) {
      setError(err.response && err.response.data && err.response.data.error ? err.response.data.error : 'Error procesando nómina');
    } finally { setProcesando(false); }
  };

  const handleProcesarIndividual = async (empleadoId) => {
    if (!window.confirm(`¿Procesar rol individual para este empleado en ${periodoMes}?`)) return;
    setProcesando(true);
    setError(null);
    try {
      await nominaAPI.procesarEmpleado({
        empleadoId,
        periodoMes,
        horasExtrasBonos: 0,
        decimoTerceroRol: 0,
        decimoCuartoRol: 0,
        fondosReservaRol: 0,
        anticiposPrestamos: 0,
      });
      setSaved('Rol individual procesado exitosamente');
      recargarRoles();
    } catch (err) {
      setError(err.response && err.response.data && err.response.data.error ? err.response.data.error : 'Error procesando rol individual');
    } finally { setProcesando(false); }
  };

  const handlePagar = async (id) => {
    if (!window.confirm('¿Marcar este rol como pagado?')) return;
    try {
      await nominaAPI.marcarPagado(id);
      setSaved('Rol marcado como pagado');
      recargarRoles();
    } catch (err) {
      setError(err.response && err.response.data && err.response.data.error ? err.response.data.error : 'Error marcando pagado');
    }
  };

  const rolesFiltrados = useMemo(() => {
    return roles.filter(r => r.periodoMes === periodoMes || periodoMes === '');
  }, [roles, periodoMes]);

  const totales = useMemo(() => {
    return rolesFiltrados.reduce((acc, r) => {
      acc.ingresos += Number(r.totalIngresos || 0);
      acc.egresos += Number(r.totalEgresos || 0);
      acc.liquido += Number(r.liquidoAPagar || 0);
      acc.iessPersonal += Number(r.aportePersonalIess || 0);
      acc.iessPatronal += Number(r.aportePatronalIess || 0);
      return acc;
    }, { ingresos: 0, egresos: 0, liquido: 0, iessPersonal: 0, iessPatronal: 0 });
  }, [rolesFiltrados]);

  const handlePdf = async (id) => {
    try {
      const res = await api.get(`/nomina/roles/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error descargando PDF:', err);
      setError('Error descargando el rol de pago PDF');
    }
  };

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">PERSONAL Y ROLES DE PAGO</span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Nómina</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Empleados, roles de pago mensuales, aportes al IESS, provisiones de beneficios automática.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setFormOpen(true); setError(null); setSaved(null); }}
            className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 text-sm">
            👥 Procesar individual
          </button>
          <button onClick={handleProcesarMes} disabled={procesando}
            className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-sm dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50">
            💼 Procesar nómina
          </button>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">{saved}</div>
      )}
      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      {/* Tabs tipo píldora */}
      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab('roles')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${tab === 'roles' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'}`}>
          💼 Roles de pago
        </button>
        <button onClick={() => setTab('empleados')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${tab === 'empleados' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'}`}>
          👥 Empleados
        </button>
      </div>

      {tab === 'roles' && (
        <>
          <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
            <div className="md:w-48">
              <label className="block text-xs text-slate-400 mb-1">Período (YYYY-MM)</label>
              <input type="month" value={periodoMes} onChange={e => setPeriodoMes(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Ingresos</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white">${fmt(totales.ingresos)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Egresos</div>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400">${fmt(totales.egresos)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Líquido a Pagar</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">${fmt(totales.liquido)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">IESS Personal (9.45%)</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white">${fmt(totales.iessPersonal)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">IESS Patronal (11.15%)</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white">${fmt(totales.iessPatronal)}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs">EMPLEADO</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs">CÉDULA</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">SUELDO</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">IESS 9.45%</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">LÍQUIDO</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">ESTADO</th>
                  <th className="px-2 py-2 text-slate-400 font-medium text-xs"></th>
                </tr>
              </thead>
              <tbody>
                {rolesFiltrados.map((r) => (
                  <tr key={r.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 font-medium">{r.empleadoNombre}</td>
                    <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 text-xs">{r.empleadoCedula}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(r.sueldoGanado)}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(r.aportePersonalIess)}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300 font-bold">${fmt(r.liquidoAPagar)}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${r.estado === 'PAGADO' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                        {r.estado === 'PAGADO' ? 'Pagado' : 'Procesado'}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center flex gap-1 justify-center">
                      <button onClick={() => navigate(`/contabilidad/nomina/rol/${r.id}`)} className="p-1 text-indigo-500 hover:bg-indigo-500/10 rounded" title="Ver Rol PDF">
                        📄
                      </button>
                      {r.estado !== 'PAGADO' && (
                        <button onClick={() => handlePagar(r.id)} className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded" title="Marcar pagado">
                          ✅
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {rolesFiltrados.length === 0 && (
                  <tr><td colSpan={7} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron roles de pago para este período.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'empleados' && (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <div className="md:w-72">
              <label className="block text-xs text-slate-400 mb-1">Buscar empleado</label>
              <input value={buscarEmp} onChange={e => setBuscarEmp(e.target.value)}
                placeholder="Nombre o cédula..."
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
            </div>
            <button onClick={() => { setFormOpen(true); setError(null); setSaved(null); }}
              className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">
              + Nuevo empleado
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs">NOMBRES Y APELLIDOS</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs">CÉDULA</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs">CARGO</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-right">SUELDO BASE</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">DÉCIMOS</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">FONDOS RESERVA</th>
                  <th className="px-3 py-2 text-slate-400 font-medium text-xs text-center">MESES</th>
                  <th className="px-2 py-2 text-slate-400 font-medium text-xs"></th>
                </tr>
              </thead>
              <tbody>
                {empleados.map((emp) => (
                  <tr key={emp.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 font-medium">{emp.nombresApellidos}</td>
                    <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 text-xs">{emp.cedula}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300 text-xs">{emp.cargo || '—'}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(emp.sueldoBase)}</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300 text-xs">{emp.acumulaDecimos ? 'Sí' : 'No (mensualizado)'}</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300 text-xs">{emp.acumulaFondosReserva ? 'Sí (mes 13+)' : 'No'}</td>
                    <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300 text-xs">{emp.mesesLaborados}</td>
                    <td className="px-2 py-2 text-center">
                      <button onClick={() => handleProcesarIndividual(emp.id)} disabled={procesando}
                        className="px-2 py-1 text-xs rounded bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50">
                        💼 Procesar
                      </button>
                    </td>
                  </tr>
                ))}
                {empleados.length === 0 && (
                  <tr><td colSpan={8} className="px-3 py-4 text-center text-slate-500 dark:text-slate-400">No se encontraron empleados.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal Nuevo Empleado */}
      {formOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Nuevo empleado</h2>
              <button onClick={() => setFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">&times;</button>
            </div>
            <form onSubmit={handleCrearEmpleado} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Cédula</label>
                  <input value={form.cedula} onChange={e => setForm({...form, cedula: e.target.value})} placeholder="1712345678" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nombres y Apellidos</label>
                  <input value={form.nombresApellidos} onChange={e => setForm({...form, nombresApellidos: e.target.value})} placeholder="Juan Pérez" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Cargo</label>
                  <input value={form.cargo} onChange={e => setForm({...form, cargo: e.target.value})} placeholder="Técnico" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Fecha de Ingreso</label>
                  <input type="date" value={form.fechaIngreso} onChange={e => setForm({...form, fechaIngreso: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Sueldo Base (mín. $482.00)</label>
                  <input type="number" step="0.01" min="482" value={form.sueldoBase} onChange={e => setForm({...form, sueldoBase: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-blue-500 outline-none" required />
                </div>
                <div className="flex flex-col gap-2 justify-end">
                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                    <input type="checkbox" checked={form.acumulaDecimos} onChange={e => setForm({...form, acumulaDecimos: e.target.checked})} className="rounded" />
                    Acumula décimos (13º y 14º)
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                    <input type="checkbox" checked={form.acumulaFondosReserva} onChange={e => setForm({...form, acumulaFondosReserva: e.target.checked})} className="rounded" />
                    Acumula fondos de reserva (desde mes 13)
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm dark:bg-indigo-600 dark:hover:bg-indigo-500">Crear empleado</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
