import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { nominaAPI } from '../../services/api';
import api from '../../services/api';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const nombrePeriodo = (p) => {
  const [anio, mes] = String(p || '').split('-');
  if (!anio || !mes) return p || '—';
  return `${MESES[Number(mes) - 1] || ''} de ${anio}`;
};

const iniciales = (nombre) => {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'EL';
  return partes.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
};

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

  const kpi = (label, value, accent, icon, valueCls = 'text-slate-900 dark:text-white') => (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-800 border-t-4 ${accent} bg-white dark:bg-slate-900 p-4 shadow-sm`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
        <span className="text-lg leading-none" aria-hidden="true">{icon}</span>
      </div>
      <p className={`mt-1 text-lg font-bold font-mono ${valueCls}`}>{value}</p>
    </div>
  );

  return (
    <div className={`min-h-screen p-6 pt-3 pb-6 transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-50 dark:bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 w-fit">
              TALENTO HUMANO · NÓMINA E IESS ECUADOR
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Nómina y Roles de Pago</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
              Gestión de personal, roles individuales o masivos, aportes al IESS (9.45% / 11.15%), provisiones y contabilización.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setTab('empleados')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap">
              <span>👤</span> Procesar individual
            </button>
            <button onClick={handleProcesarMes} disabled={procesando}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2 disabled:opacity-50">
              <span>⚡</span> Procesar nómina
            </button>
          </div>
        </div>
      </div>

      {saved && (
        <div className="mb-3 p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 dark:text-emerald-400 text-sm">{saved}</div>
      )}
      {error && (
        <div className="mb-3 p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 dark:text-rose-400 text-sm">{error}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTab('roles')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${tab === 'roles' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
            📄 Roles de pago
          </button>
          <button onClick={() => setTab('empleados')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${tab === 'empleados' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
            👥 Empleados
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Período (YYYY-MM)</label>
            <input type="month" value={periodoMes} onChange={e => setPeriodoMes(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" />
            <span className="text-xs text-slate-500 dark:text-slate-400">{nombrePeriodo(periodoMes)}</span>
          </div>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs">🔍</span>
            <input value={buscarEmp} onChange={e => setBuscarEmp(e.target.value)}
              placeholder="Buscar empleado..."
              className="w-56 pl-8 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" />
          </div>
        </div>
      </div>

      {tab === 'roles' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
            {kpi('TOTAL INGRESOS', `$${fmt(totales.ingresos)}`, 'border-t-sky-500', '💰')}
            {kpi('TOTAL EGRESOS', `$${fmt(totales.egresos)}`, 'border-t-rose-500', '📤', 'text-rose-600 dark:text-rose-400')}
            {kpi('LÍQUIDO A PAGAR', `$${fmt(totales.liquido)}`, 'border-t-emerald-500', '💵', 'text-emerald-600 dark:text-emerald-400')}
            {kpi('IESS PERSONAL (9.45%)', `$${fmt(totales.iessPersonal)}`, 'border-t-amber-500', '🛡️')}
            {kpi('IESS PATRONAL (11.15%)', `$${fmt(totales.iessPatronal)}`, 'border-t-indigo-500', '🏦')}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">Cargando roles de pago…</div>
            ) : rolesFiltrados.length === 0 ? (
              <div className="p-10 text-center">
                <div className="text-4xl">💼</div>
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">No hay roles de pago generados para este período</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
                  Procesa la nómina de {nombrePeriodo(periodoMes)} para generar los roles individuales y masivos con sus aportes al IESS y liquidos de pago.
                </p>
                <button onClick={handleProcesarMes} disabled={procesando}
                  className="mt-4 inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap disabled:opacity-50">
                  <span>⚡</span> Procesar nómina del mes
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[980px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">EMPLEADO</th>
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">CÉDULA</th>
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">SUELDO</th>
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">IESS 9.45%</th>
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">LÍQUIDO</th>
                      <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">ESTADO</th>
                      <th className="px-2 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rolesFiltrados.map((r) => (
                      <tr key={r.id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600/10 text-xs font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                              {iniciales(r.empleadoNombre)}
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">{r.empleadoNombre}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300 text-xs">{r.empleadoCedula}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(r.sueldoGanado)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">${fmt(r.aportePersonalIess)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white font-bold">${fmt(r.liquidoAPagar)}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            r.estado === 'PAGADO'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}>
                            {r.estado === 'PAGADO' ? '• Pagado' : '• Generado'}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center justify-end gap-1.5">
                            <button onClick={() => navigate(`/contabilidad/nomina/rol/${r.id}`)} className="px-2 py-1 text-xs rounded-lg border border-indigo-300 dark:border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 whitespace-nowrap">
                              PDF Rol
                            </button>
                            {r.estado !== 'PAGADO' && (
                              <button onClick={() => handlePagar(r.id)} className="px-2 py-1 text-xs rounded-lg border border-emerald-300 dark:border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 whitespace-nowrap">
                                Pagar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'empleados' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {empleados.length} {empleados.length === 1 ? 'empleado cargado' : 'empleados cargados'}
            </p>
            <button onClick={() => { setFormOpen(true); setError(null); setSaved(null); }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap inline-flex items-center gap-2">
              <span>+</span> Nuevo empleado
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[900px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">NOMBRES Y APELLIDOS</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">CÉDULA</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs">CARGO</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-right">SUELDO BASE</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">DÉCIMOS</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">FONDOS RESERVA</th>
                    <th className="px-3 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs text-center">MESES</th>
                    <th className="px-2 py-2 text-slate-600 dark:text-slate-400 font-medium text-xs"></th>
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
                          className="px-2.5 py-1 text-xs rounded-lg border border-emerald-300 dark:border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50 whitespace-nowrap">
                          Procesar rol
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
          </div>
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[50] flex items-center justify-center" onClick={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={(e) => e.stopPropagation()} />
          <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-2xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Nuevo empleado</h2>
              <button onClick={() => setFormOpen(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">&times;</button>
            </div>
            <form onSubmit={handleCrearEmpleado} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Cédula</label>
                  <input value={form.cedula} onChange={e => setForm({...form, cedula: e.target.value})} placeholder="1712345678" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Nombres y Apellidos</label>
                  <input value={form.nombresApellidos} onChange={e => setForm({...form, nombresApellidos: e.target.value})} placeholder="Juan Pérez" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Cargo</label>
                  <input value={form.cargo} onChange={e => setForm({...form, cargo: e.target.value})} placeholder="Técnico" className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Fecha de Ingreso</label>
                  <input type="date" value={form.fechaIngreso} onChange={e => setForm({...form, fechaIngreso: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Sueldo Base (mín. $482.00)</label>
                  <input type="number" step="0.01" min="482" value={form.sueldoBase} onChange={e => setForm({...form, sueldoBase: e.target.value})} className="w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 text-right focus:border-indigo-500 outline-none" required />
                </div>
                <div className="flex flex-col gap-2 justify-end">
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input type="checkbox" checked={form.acumulaDecimos} onChange={e => setForm({...form, acumulaDecimos: e.target.checked})} className="rounded" />
                    Acumula décimos (13º y 14º)
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input type="checkbox" checked={form.acumulaFondosReserva} onChange={e => setForm({...form, acumulaFondosReserva: e.target.checked})} className="rounded" />
                    Acumula fondos de reserva (desde mes 13)
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-slate-100 text-sm">Cancelar</button>
                <button type="submit" className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm">Crear empleado</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
