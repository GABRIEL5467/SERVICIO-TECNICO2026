import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { UserPlus, CreditCard, FileText, Shield } from 'lucide-react';

export default function ClientesPage() {
  const { addToast } = useToast();
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    cargar();
  }, [query]);

  const cargar = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clientes', { params: { q: query || undefined } });
      setClientes(res.data || []);
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudieron cargar los clientes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const verHistorial360 = async (id) => {
    try {
      const res = await api.get(`/clientes/${id}/historial-360`);
      addToast({
        title: 'Historial 360°',
        description: res.data.facturasCount + ' facturas, ' + res.data.ordenesCount + ' órdenes. Total: $' + res.data.totalGastado,
        variant: 'success',
      });
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo cargar el historial 360°', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen pt-3 pb-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Clientes</h1>
        <p className="text-sm text-slate-400">Gestión de clientes y vínculo con facturación y garantías</p>
      </div>

      <div className="mb-6">
        <input
          type="text"
          placeholder="Buscar por nombre, cédula o teléfono..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      {loading ? (
        <p className="text-slate-400">Cargando clientes...</p>
      ) : (
        <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Cédula / RUC</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Nombre</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Teléfono</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Email</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">Tipo</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => (
                <tr key={c.id} className="border-t border-slate-800 hover:bg-slate-700 transition-colors">
                  <td className="px-4 py-3 text-slate-200">{c.numeroIdentificacion}</td>
                  <td className="px-4 py-3 text-slate-100 font-medium">{c.nombre}</td>
                  <td className="px-4 py-3 text-slate-300">{c.telefono || '-'}</td>
                  <td className="px-4 py-3 text-slate-300">{c.email || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={c.esConsumidorFinal ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200'}>
                      <CreditCard className="w-3 h-3 mr-1" /> {c.esConsumidorFinal ? 'Consumidor Final' : 'Cliente'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => verHistorial360(c.id)} className="text-xs">
                      <FileText className="w-3 h-3 mr-1" /> Historial 360°
                    </Button>
                  </td>
                </tr>
              ))}
              {clientes.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No se encontraron clientes
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8 bg-slate-800 border border-slate-700 rounded-xl p-6">
        <h2 className="text-lg font-bold mb-4">
          <Shield className="w-4 h-4 mr-2" /> Garantía: 30 días calendario
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Las garantías se evalúan desde la fecha de emisión de la factura de venta y tienen una cobertura de <span className="text-emerald-400 font-semibold">30 días calendario</span> según la normativa ecuatoriana.
        </p>
        <p className="text-sm text-slate-400">
          Usa el módulo <strong>Garantías / Consulta IMEI</strong> para verificar la cobertura de una unidad específica.
        </p>
      </div>
    </div>
  );
}
