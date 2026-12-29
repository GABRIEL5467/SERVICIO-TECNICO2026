import React, { useState } from 'react';
import { inventarioAPI } from '../services/api';
import CopilotoGarantiaModal from '../components/ia/CopilotoGarantiaModal';
import { Search, Shield, CheckCircle, AlertTriangle, Calendar, User, FileText, Package } from 'lucide-react';

const formatFecha = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return String(iso);
  }
};

export default function GarantiasPage() {
  const [open, setOpen] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  const consultar = async (e) => {
    if (e) e.preventDefault();
    const c = codigo.trim();
    if (!c) return;
    setLoading(true);
    setError('');
    setResultado(null);
    try {
      const res = await inventarioAPI.buscarSerieImei(c);
      const data = res.data || [];
      if (Array.isArray(data) && data.length > 0) {
        setResultado(data[0]);
      } else {
        setError('No se encontró ninguna serie/IMEI con ese código.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Error al consultar la garantía.');
    } finally {
      setLoading(false);
    }
  };

  const enGarantia = resultado?.enGarantia;
  const estado = resultado?.estado || '';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white pt-3 px-5 pb-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Garantías / Consulta IMEI</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Consulta la trazabilidad y cobertura de garantía por IMEI/Serie</p>
          </div>
        </div>
        <button onClick={() => setOpen(true)} className="px-4 py-2 bg-blue-600 rounded text-white text-sm font-medium hover:bg-blue-500 transition-colors">
          Abrir Copiloto
        </button>
      </div>

      <CopilotoGarantiaModal isOpen={open} onClose={() => setOpen(false)} />

      {/* Buscador */}
      <form onSubmit={consultar} className="mb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Escanea o escribe el IMEI / Número de Serie (ej. 355905240858739)"
              autoFocus
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:border-blue-500 focus:ring-blue-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !codigo.trim()}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Consultando...' : 'Consultar'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      {resultado && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-500" />
              {resultado.productoNombre || 'Producto'}
            </h2>
            {estado === 'DISPONIBLE' ? (
              <span className="px-3 py-1.5 rounded-full text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                Disponible
              </span>
            ) : estado === 'EN_GARANTIA_PROVEEDOR' ? (
              <span className="px-3 py-1.5 rounded-full text-sm font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700">
                En Garantía Proveedor
              </span>
            ) : estado === 'VENDIDO' ? (
              enGarantia ? (
                <span className="px-3 py-1.5 rounded-full text-sm font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700">
                  ✅ En Garantía Vigente
                </span>
              ) : (
                <span className="px-3 py-1.5 rounded-full text-sm font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-700">
                  ⚠️ Garantía Vencida
                </span>
              )
            ) : (
              <span className="px-3 py-1.5 rounded-full text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                {estado}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Package className="w-4 h-4 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">IMEI / Serie:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">{resultado.numeroSerie}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Shield className="w-4 h-4 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Estado actual:</span>
                <span className="font-medium text-slate-900 dark:text-white">{estado}</span>
              </div>
              {resultado.cliente && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Cliente:</span>
                  <span className="font-medium text-slate-900 dark:text-white">{resultado.cliente}</span>
                </div>
              )}
              {resultado.numeroFactura && (
                <div className="flex items-center gap-2 text-sm">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Factura de venta:</span>
                  <span className="font-medium text-slate-900 dark:text-white">{resultado.numeroFactura}</span>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Fecha de ingreso:</span>
                <span className="font-medium text-slate-900 dark:text-white">{formatFecha(resultado.fechaIngreso)}</span>
              </div>
              {resultado.fechaVenta && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Fecha de venta:</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatFecha(resultado.fechaVenta)}</span>
                </div>
              )}
              {resultado.garantiaLimite && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Límite de garantía (30 días):</span>
                  <span className={`font-medium ${enGarantia ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatFecha(resultado.garantiaLimite)}
                  </span>
                </div>
              )}
              {resultado.id && (
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">ID Serie:</span>
                  <span className="font-medium text-slate-900 dark:text-white">{resultado.id}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
