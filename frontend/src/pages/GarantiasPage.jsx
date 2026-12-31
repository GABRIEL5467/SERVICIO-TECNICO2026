import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { inventarioAPI } from '../services/api';
import CopilotoGarantiaModal from '../components/ia/CopilotoGarantiaModal';
import { Search, Shield, CheckCircle, AlertTriangle, Calendar, User, FileText, Package, ShieldAlert, Clock, Activity, X, ArrowRight, Layers, Target, Building2 } from 'lucide-react';

const formatFecha = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return String(iso);
  }
};

const tryCount = async (url) => {
  try {
    const res = await api.get(url);
    const data = res.data || {};
    if (typeof data === 'number') return data;
    if (data && typeof data.count === 'number') return data.count;
    if (data && typeof data.total === 'number') return data.total;
    if (Array.isArray(data)) return data.length;
    return 0;
  } catch {
    return 0;
  }
};

const tryList = async (url) => {
  try {
    const res = await api.get(url);
    const data = res.data || [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

export default function GarantiasPage() {
  const [open, setOpen] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // KPIs
  const [kpis, setKpis] = useState({
    disponible: 0,
    vendidos: 0,
    rma: 0,
    cobertura: '12 Meses / 365 Días',
  });
  const [ultimos, setUltimos] = useState([]);
  const [cargandoKpis, setCargandoKpis] = useState(false);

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

  const limpiar = () => {
    setCodigo('');
    setResultado(null);
    setError('');
  };

  const cargarKpis = useCallback(async () => {
    setCargandoKpis(true);
    try {
      const [disp, ven, rma, ult] = await Promise.all([
        tryCount('/api/inventario/series/count?estado=DISPONIBLE'),
        tryCount('/api/inventario/series/count?estado=VENDIDO'),
        tryCount('/api/inventario/series/count?estado=EN_GARANTIA_PROVEEDOR'),
        tryList('/api/inventario/series/ultimos?limit=10'),
      ]);
      setKpis({
        disponible: disp,
        vendidos: ven,
        rma: rma,
        cobertura: '12 Meses / 365 Días',
      });
      setUltimos(ult);
    } catch {
      setKpis({ disponible: 0, vendidos: 0, rma: 0, cobertura: '12 Meses / 365 Días' });
      setUltimos([]);
    } finally {
      setCargandoKpis(false);
    }
  }, []);

  useEffect(() => {
    cargarKpis();
  }, [cargarKpis]);

  const enGarantia = resultado?.enGarantia;
  const estado = resultado?.estado || '';

  const estadoLabel = (st) => {
    if (st === 'DISPONIBLE') return 'Disponible';
    if (st === 'EN_GARANTIA_PROVEEDOR') return 'En Garantía Proveedor';
    if (st === 'VENDIDO') return enGarantia ? 'En Garantía Vigente' : 'Garantía Vencida';
    return st;
  };

  const badgeColor = (st) => {
    if (st === 'DISPONIBLE') return 'text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/20 bg-emerald-50 dark:bg-emerald-900/10';
    if (st === 'EN_GARANTIA_PROVEEDOR') return 'text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/20 bg-amber-50 dark:bg-amber-900/10';
    if (st === 'VENDIDO') return enGarantia ? 'text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/20 bg-emerald-50 dark:bg-emerald-900/10' : 'text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/20 bg-rose-50 dark:bg-rose-900/10';
    return 'text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-800/20 bg-slate-50 dark:bg-slate-900/10';
  };

  const imprimirCertificado = () => {
    if (!resultado) return;
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-slate-950 text-slate-900 dark:text-white pt-3 px-5 pb-6">
      {/* Cabecera Ejecutiva */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center shadow-lg border border-emerald-200 dark:border-emerald-800/30">
            <Shield className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30">
              TRAZABILIDAD Y COBERTURA DE GARANTÍA
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Garantías / Consulta IMEI</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Audita el ciclo de vida completo de cada equipo: compra al proveedor, ingreso a Kardex, venta, cliente y reparaciones.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto justify-end md:justify-start">
          <button
            onClick={() => navigate('/garantias-proveedor')}
            className="inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <Layers className="w-4 h-4" /> 🛠️ Garantías RMA
          </button>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition-colors shadow-lg shadow-blue-900/20"
          >
            <ShieldAlert className="w-4 h-4" /> 🤖 Abrir Copiloto IA
          </button>
        </div>
      </div>

      {open && <CopilotoGarantiaModal isOpen={open} onClose={() => setOpen(false)} numeroSerieInicial={codigo} />}

      {/* Buscador Láser Central */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
        <div className="flex items-center gap-3 mb-3">
          <Search className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Consulta de IMEI / Número de Serie</span>
        </div>
        <form onSubmit={consultar} className="flex gap-3 max-w-xl">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 dark:text-slate-400" />
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Escanea o escribe el IMEI / Número de Serie (ej. 355905240858739)"
              autoFocus
              className="w-full pl-12 pr-10 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 outline-none transition-colors"
              spellCheck={false}
              autoComplete="off"
            />
            {codigo.trim() && (
              <button
                type="button"
                onClick={limpiar}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !codigo.trim()}
            className="px-5 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-blue-900/20 flex items-center gap-2 whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Consultando...' : '🔍 Consultar IMEI'}
          </button>
        </form>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm border-t-4 border-t-emerald-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">IMEIs EN STOCK DISPONIBLE</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpis.disponible}</p>
            </div>
            <Package className="w-6 h-6 text-emerald-500 dark:text-emerald-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm border-t-4 border-t-sky-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">EQUIPOS VENDIDOS / CON GARANTÍA</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpis.vendidos}</p>
            </div>
            <Target className="w-6 h-6 text-sky-500 dark:text-sky-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm border-t-4 border-t-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">GARANTÍAS RMA PROVEEDOR</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpis.rma}</p>
            </div>
            <Building2 className="w-6 h-6 text-amber-500 dark:text-amber-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm border-t-4 border-t-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">COBERTURA ESTÁNDAR</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{kpis.cobertura}</p>
            </div>
            <Clock className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
          </div>
        </div>
      </div>

      {/* Línea de Tiempo (cuando hay resultado) */}
      {resultado && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-5">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-500" /> Línea de Tiempo del IMEI
            </h2>
            <button onClick={imprimirCertificado} className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              Certificado
            </button>
          </div>

          <div className="relative">
            <div className="absolute left-3 top-6 bottom-6 w-0.5 bg-slate-200 dark:bg-slate-700" />
            {[
              { paso: '1', titulo: 'Compra / Ingreso', fecha: resultado.fechaIngreso, estado: 'Completado', color: 'text-emerald-600 dark:text-emerald-400' },
              { paso: '2', titulo: 'Venta / Factura', fecha: resultado.fechaVenta || '-', estado: resultado.numeroFactura ? 'Completado' : 'Pendiente', color: 'text-sky-600 dark:text-sky-400' },
              { paso: '3', titulo: 'Estado de Garantía y Días Restantes', fecha: resultado.garantiaLimite || '-', estado: enGarantia ? 'Vigente' : 'Vencido', color: enGarantia ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400' },
              { paso: '4', titulo: 'Historial de Taller', fecha: '-', estado: 'Sin reparaciones', color: 'text-slate-500 dark:text-slate-500' },
            ].map((paso, i) => (
              <div key={i} className="flex items-start gap-4 relative z-10 mb-8 last:mb-0">
                <div className="flex-shrink-0 w-10 h-10 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center text-sm font-bold text-slate-900 dark:text-white shadow-sm ring-2 ring-transparent">
                  {paso.paso}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${paso.color}`}>{paso.titulo}</span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/50 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">{paso.estado}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{paso.fecha}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <Package className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">IMEI / Serie:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{resultado.numeroSerie}</span>
              </div>
              <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <Shield className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Estado actual:</span>
                <span className={`font-medium px-2 py-0.5 rounded ${badgeColor(estado)}`}>
                  {estadoLabel(estado)}
                </span>
              </div>
              {resultado.cliente && (
                <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <User className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Cliente:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{resultado.cliente}</span>
                </div>
              )}
              {resultado.numeroFactura && (
                <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Factura de venta:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{resultado.numeroFactura}</span>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <Calendar className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">Fecha de ingreso:</span>
                <span className="font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{formatFecha(resultado.fechaIngreso)}</span>
              </div>
              {resultado.fechaVenta && (
                <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <Calendar className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Fecha de venta:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{formatFecha(resultado.fechaVenta)}</span>
                </div>
              )}
              {resultado.garantiaLimite && (
                <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                  <Calendar className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span className="text-slate-500 dark:text-slate-400">Límite de garantía (30 días):</span>
                  <span className={`font-medium ml-auto ${enGarantia ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatFecha(resultado.garantiaLimite)}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <CheckCircle className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">ID Serie:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-900 dark:text-white ml-auto">{resultado.id}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actividad Reciente (cuando no hay resultado) */}
      {!resultado && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm mb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-slate-500 dark:text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">📋 Últimos IMEIs registrados / vendidos</h2>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${cargandoKpis ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
              {cargandoKpis ? 'Actualizando…' : 'En vivo'}
            </span>
          </div>

          {cargandoKpis && (
            <div className="flex items-center justify-center py-6 text-slate-500">
              <div className="flex gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
                ))}
              </div>
            </div>
          )}

          {!cargandoKpis && ultimos.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm divide-y divide-slate-100 dark:divide-slate-800">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/50 text-left">
                    <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">IMEI / Serie</th>
                    <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Equipo / Modelo</th>
                    <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Estado</th>
                    <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Cliente / Proveedor</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {ultimos.slice(0, 10).map((s) => {
                    const serie = s.numeroSerie || s.serie || s.codigo || '-';
                    const equipo = s.productoNombre || s.descripcion || s.modelo || '-';
                    const est = s.estado || 'DISPONIBLE';
                    const cliente = s.cliente || s.proveedor || '-';
                    return (
                      <tr
                        key={s.id || serie}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group"
                        onClick={() => {
                          setCodigo(serie);
                          consultar(new Event('submit', { cancelable: true }));
                        }}
                      >
                        <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{serie}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{equipo}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${badgeColor(est)}`}>{estadoLabel(est)}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{cliente}</td>
                        <td className="px-4 py-3 text-right">
                          <button className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 flex items-center gap-1">
                            Ver Ficha <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!cargandoKpis && ultimos.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 text-slate-400 dark:text-slate-500">
                <Package className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">No hay IMEIs registrados recientemente.</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Escanea un IMEI desde el buscador superior para comenzar la trazabilidad.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
