import { useState, useEffect } from 'react';
import { gastosAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2 } from 'lucide-react';

const hoy = () => new Date().toISOString().slice(0, 10);
const inicioMes = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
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
    <div className="p-6 bg-slate-950 min-h-screen pt-3 pb-6 text-slate-100">
      <h1 className="text-xl font-bold mb-4">Gastos Operativos y Caja Chica</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Gastos de Hoy</div>
          <div className="text-2xl font-bold text-rose-400">${totalHoy.toFixed(2)}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Gastos del Mes</div>
          <div className="text-2xl font-bold text-amber-400">${totalMes.toFixed(2)}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Salidas de Efectivo Gaveta</div>
          <div className="text-2xl font-bold text-emerald-400">${salidasEfectivo.toFixed(2)}</div>
        </div>
      </div>

      <form onSubmit={guardar} className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4 grid grid-cols-1 md:grid-cols-6 gap-2">
        <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-sm">
          {['CAJA_CHICA','SERVICIOS_BASICOS','FLETES_ENVIOS','INSUMOS_TALLER','ALIMENTACION','NOMINA_ADELANTOS','OTROS'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Descripción" className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-sm md:col-span-2" />
        <input type="number" step="0.01" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} placeholder="Monto" className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-sm" />
        <select value={form.metodoPago} onChange={(e) => setForm({ ...form, metodoPago: e.target.value })} className="bg-slate-950 border border-slate-700 rounded px-2 py-2 text-sm">
          <option value="EFECTIVO_GAVETA">EFECTIVO_GAVETA</option>
          <option value="TRANSFERENCIA">TRANSFERENCIA</option>
          <option value="TARJETA">TARJETA</option>
        </select>
        <button type="button" onClick={guardar} className="bg-blue-600 hover:bg-blue-500 rounded px-3 py-2 text-sm flex items-center justify-center gap-1"><Plus className="w-4 h-4" /> Registrar</button>
      </form>

      <div className="flex gap-2 mb-3">
        <input type="date" value={filtros.fechaInicio} onChange={(e) => setFiltros({ ...filtros, fechaInicio: e.target.value })} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
        <input type="date" value={filtros.fechaFin} onChange={(e) => setFiltros({ ...filtros, fechaFin: e.target.value })} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
        <button onClick={cargar} className="bg-slate-700 hover:bg-slate-600 rounded px-3 py-1 text-sm">Filtrar</button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-slate-800">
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
            {gastos.map((g) => (
              <tr key={g.id} className="border-t border-slate-800">
                <td className="px-3 py-2">{g.fecha?.slice(0, 16).replace('T', ' ')}</td>
                <td className="px-3 py-2">{g.categoria}</td>
                <td className="px-3 py-2">{g.descripcion}</td>
                <td className="px-3 py-2 text-right">${Number(g.monto || 0).toFixed(2)}</td>
                <td className="px-3 py-2">{g.metodoPago}</td>
                <td className="px-3 py-2 text-center">
                  {user?.rol === 'ADMIN' && (
                    <button onClick={() => eliminar(g.id)} className="text-rose-400 hover:text-rose-300"><Trash2 className="w-3 h-3" /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}