import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { gastosAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2, Wallet, CalendarDays, CircleDollarSign } from 'lucide-react';

const hoy = () => new Date().toISOString().slice(0, 10);
const inicioMes = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

const metodoInfo = (metodo) => {
  if (metodo === 'EFECTIVO_GAVETA') return { icon: '💵', label: 'Efectivo Gaveta' };
  if (metodo === 'TRANSFERENCIA') return { icon: '🏦', label: 'Transferencia' };
  return { icon: '💳', label: 'Tarjeta' };
};

export default function GastosPage() {
  const { user } = useAuth();
  const [gastos, setGastos] = useState([]);
  const [filtros, setFiltros] = useState({ fechaInicio: inicioMes(), fechaFin: hoy() });
  const [form, setForm] = useState({
    categoria: 'CAJA_CHICA',
    descripcion: '',
    monto: '',
    metodoPago: 'EFECTIVO_GAVETA',
    numeroComprobante: '',
  });

  const cargar = async () => {
    const r = await gastosAPI.listar(filtros.fechaInicio, filtros.fechaFin);
    setGastos(r.data?.gastos || []);
  };

  useEffect(() => { cargar(); }, []);

  const guardar = async (e) => {
    if (e) e.preventDefault();
    try {
      await gastosAPI.crear({ ...form, monto: Number(form.monto), fecha: new Date().toISOString() });
      setForm({ categoria: 'CAJA_CHICA', descripcion: '', monto: '', metodoPago: 'EFECTIVO_GAVETA', numeroComprobante: '' });
      await cargar();
    } catch (err) {
      alert(err?.response?.data?.message || 'No se pudo registrar el gasto');
    }
  };

  const eliminar = async (id) => {
    await gastosAPI.eliminar(id);
    await cargar();
  };

  const gastosHoy = gastos.filter((g) => g.fecha?.slice(0, 10) === hoy());
  const totalHoy = gastosHoy.reduce((a, g) => a + Number(g.monto || 0), 0);
  const totalMes = gastos.reduce((a, g) => a + Number(g.monto || 0), 0);
  const salidasEfectivo = gastos.filter((g) => g.metodoPago === 'EFECTIVO_GAVETA').reduce((a, g) => a + Number(g.monto || 0), 0);

  return (
    <div className="p-6 bg-slate-50 dark:bg-slate-950 min-h-screen pt-3 pb-6 text-slate-900 dark:text-white">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1 text-[10px] font-bold tracking-wider text-rose-700 dark:text-rose-300">
              TESORERÍA Y CONTROL DE EGRESOS
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Gastos Operativos y Caja Chica</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Registro de egresos menores de gaveta, servicios básicos, suministros y gastos deducibles con contabilización automática.
            </p>
          </div>
          <Link
            to="/corte-caja"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/25 transition-colors whitespace-nowrap"
          >
            💰 Corte de Caja del Día
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Gastos de Hoy</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">${totalHoy.toFixed(2)}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Egresos registrados en la jornada</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Gastos del Mes</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
              <CalendarDays className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">${totalMes.toFixed(2)}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Acumulado del período mensual</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Salidas de Efectivo Gaveta</span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <CircleDollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">${salidasEfectivo.toFixed(2)}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Descuenta directo del arqueo de caja</div>
        </div>
      </div>

      <form onSubmit={guardar} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Categoría</label>
            <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40">
              {['CAJA_CHICA','SERVICIOS_BASICOS','FLETES_ENVIOS','INSUMOS_TALLER','ALIMENTACION','NOMINA_ADELANTOS','OTROS'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Descripción del gasto</label>
            <input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Descripción" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Monto ($)</label>
            <input type="number" step="0.01" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} placeholder="0.00" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">Método de salida</label>
            <select value={form.metodoPago} onChange={(e) => setForm({ ...form, metodoPago: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40">
              <option value="EFECTIVO_GAVETA">💵 Efectivo Gaveta</option>
              <option value="TRANSFERENCIA">🏦 Transferencia</option>
              <option value="TARJETA">💳 Tarjeta</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-5 py-2.5 rounded-xl whitespace-nowrap transition-colors">
              <Plus className="w-4 h-4" />
              + Registrar Gasto
            </button>
          </div>
        </div>
      </form>

      <div className="flex gap-2 mb-3">
        <input type="date" value={filtros.fechaInicio} onChange={(e) => setFiltros({ ...filtros, fechaInicio: e.target.value })} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm" />
        <input type="date" value={filtros.fechaFin} onChange={(e) => setFiltros({ ...filtros, fechaFin: e.target.value })} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-sm" />
        <button onClick={cargar} className="bg-slate-700 hover:bg-slate-600 rounded px-3 py-1 text-sm">Filtrar</button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
            <tr>
              <th className="px-3 py-2 text-left">Fecha</th>
              <th className="px-3 py-2 text-left">Categoría</th>
              <th className="px-3 py-2 text-left">Descripción</th>
              <th className="px-3 py-2 text-right">Monto</th>
              <th className="px-3 py-2 text-left">Método</th>
              <th className="px-3 py-2 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {gastos.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-0">
                  <div className="p-10 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-3xl">🧾</div>
                    <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">No hay gastos registrados en este período</h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                      Registra un egreso en el formulario o ajusta el rango de fechas para consultar la información.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              gastos.map((g) => (
                <tr key={g.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{g.fecha?.slice(0, 16).replace('T', ' ')}</td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-2.5 py-1 text-xs font-semibold">
                      {g.categoria}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">{g.descripcion}</td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-900 dark:text-white">${Number(g.monto || 0).toFixed(2)}</td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-100">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span aria-hidden="true">{metodoInfo(g.metodoPago).icon}</span>
                      {metodoInfo(g.metodoPago).label}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {user?.rol === 'ADMIN' && (
                      <button onClick={() => eliminar(g.id)} className="text-rose-700 dark:text-rose-400 hover:text-rose-300"><Trash2 className="w-3 h-3" /></button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}