import React, { useState, useEffect } from 'react';
import { useToast } from '../ui/Toast';
import { rmaAPI } from '../../services/api';

export default function GarantiasProveedorPage() {
  const { addToast } = useToast();

  const [panel, setPanel] = useState(null);
  const [loading, setLoading] = useState(false);

  const [envioModal, setEnvioModal] = useState(false);
  const [imei, setImei] = useState('');
  const [imeiLoading, setImeiLoading] = useState(false);
  const [imeiData, setImeiData] = useState(null);
  const [motivoFalla, setMotivoFalla] = useState('');
  const [registrando, setRegistrando] = useState(false);

  const [resolucionModal, setResolucionModal] = useState(false);
  const [rmaSeleccionado, setRmaSeleccionado] = useState(null);
  const [resolucionTipo, setResolucionTipo] = useState('');
  const [numeroSerieImeiNuevo, setNumeroSerieImeiNuevo] = useState('');
  const [numeroNotaCredito, setNumeroNotaCredito] = useState('');
  const [observacionCierre, setObservacionCierre] = useState('');
  const [resolviendo, setResolviendo] = useState(false);

  const fetchPanel = async () => {
    setLoading(true);
    try {
      const resp = await rmaAPI.listado();
      setPanel(resp.data);
    } catch (e) {
      addToast({ title: 'Error', description: 'No se pudo cargar el panel RMA', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPanel();
  }, []);

  const abrirEnvio = () => {
    setImei('');
    setImeiData(null);
    setMotivoFalla('');
    setEnvioModal(true);
    setTimeout(() => {
      const el = document.getElementById('imei-input');
      if (el) el.focus();
    }, 100);
  };

  const handleImeiChange = async (e) => {
    const valor = e.target.value;
    setImei(valor);
    if (valor.length >= 7 && (e.key === 'Enter' || e.key === 'Tab' || e.type === 'blur')) {
      await consultarImei(valor);
    }
  };

  const consultarImei = async (valorImei) => {
    if (!valorImei || valorImei.trim().length < 7) return;
    setImeiLoading(true);
    try {
      const resp = await rmaAPI.buscarImei(valorImei.trim());
      setImeiData(resp.data);
      if (resp.data.existeRmaAbierto) {
        addToast({ title: 'RMA abierto', description: 'Este IMEI ya tiene un RMA en trámite con el proveedor', variant: 'warning' });
      }
    } catch (e) {
      setImeiData(null);
      addToast({ title: 'IMEI no encontrado', description: e.response?.data?.message || 'El IMEI/Serie no está registrado', variant: 'destructive' });
    } finally {
      setImeiLoading(false);
    }
  };

  const registrarEnvio = async () => {
    if (!imeiData) return;
    setRegistrando(true);
    try {
      await rmaAPI.registrarEnvio({
        numeroSerieImei: imei,
        proveedorNombre: imeiData.proveedor || '',
        numeroFacturaCompraRef: imeiData.numeroFacturaCompra || '',
        motivoFalla: motivoFalla.trim(),
      });
      addToast({ title: 'RMA registrado', description: 'Equipo enviado a garantía del proveedor', variant: 'success' });
      setEnvioModal(false);
      fetchPanel();
    } catch (e) {
      addToast({ title: 'Error al registrar', description: e.response?.data?.message || 'No se pudo registrar el envío', variant: 'destructive' });
    } finally {
      setRegistrando(false);
    }
  };

  const abrirResolucion = (rma) => {
    setRmaSeleccionado(rma);
    setResolucionTipo('');
    setNumeroSerieImeiNuevo('');
    setNumeroNotaCredito('');
    setObservacionCierre('');
    setResolucionModal(true);
  };

  const registrarResolucion = async () => {
    if (!rmaSeleccionado || !resolucionTipo) return;
    if (resolucionTipo === 'CAMBIO_UNIDAD_NUEVA' && !numeroSerieImeiNuevo) {
      addToast({ title: 'IMEI nuevo requerido', description: 'Ingrese el IMEI de reemplazo para cambio de unidad', variant: 'warning' });
      return;
    }
    if (resolucionTipo === 'NOTA_CREDITO' && !numeroNotaCredito) {
      addToast({ title: 'N° Nota de Crédito requerido', description: 'Ingrese el N° de nota de crédito', variant: 'warning' });
      return;
    }
    setResolviendo(true);
    try {
      await rmaAPI.resolver(rmaSeleccionado.id, {
        resolucionTipo,
        numeroSerieImeiNuevo: resolucionTipo === 'CAMBIO_UNIDAD_NUEVA' ? numeroSerieImeiNuevo : null,
        numeroNotaCredito: resolucionTipo === 'NOTA_CREDITO' ? numeroNotaCredito : null,
        observacionCierre: observacionCierre.trim(),
      });
      addToast({ title: 'RMA resuelto', description: 'Caso de garantía cerrado correctamente', variant: 'success' });
      setResolucionModal(false);
      fetchPanel();
    } catch (e) {
      addToast({ title: 'Error al resolver', description: e.response?.data?.message || 'No se pudo resolver el RMA', variant: 'destructive' });
    } finally {
      setResolviendo(false);
    }
  };

  const estadoBadge = (estado) => {
    const abierto = estado === 'ENVIADO_PROVEEDOR';
    return (
      <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${abierto ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-green-500/20 text-green-400 border border-green-500/30'}`}>
        {abierto ? 'EN PROVEEDOR' : 'CERRADO'}
      </span>
    );
  };

  const kpi = panel?.kpis;

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen pt-3 px-5 pb-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">🛡️ Garantías a Proveedores (RMA)</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm">Gestión de envíos de equipos defectuosos a proveedores por IMEI/Serie</p>
        </div>
        <button
          onClick={abrirEnvio}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors text-sm font-medium"
        >
          <span>+</span> Enviar Equipo a Garantía Proveedor
        </button>
      </div>

      {kpi && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold">En trámite con proveedor</div>
            <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">{kpi.abiertosEnProveedor}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold">Resueltos con cambio físico</div>
            <div className="text-3xl font-bold text-green-400">{kpi.cerradosConCambio}</div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold">Resueltos con nota de crédito</div>
            <div className="text-3xl font-bold text-sky-700 dark:text-sky-400">{kpi.cerradosNotaCredito}</div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Seguimiento de casos RMA</h2>
          {loading && <span className="text-xs text-sky-700 dark:text-sky-400 animate-pulse">Cargando...</span>}
        </div>

        {!panel || loading ? (
          <div className="text-center py-10 text-slate-600 dark:text-slate-400">Cargando casos RMA...</div>
        ) : panel.listado.length === 0 ? (
          <div className="text-center py-10 text-slate-600 dark:text-slate-400">No hay casos RMA registrados.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-600 dark:text-slate-400">
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Código RMA</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Fecha envío</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Producto</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">IMEI / Serie</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Proveedor / Factura</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Motivo</th>
                  <th className="pb-3 font-semibold text-slate-800 dark:text-slate-100">Estado</th>
                  <th className="pb-3 font-semibold text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {panel.listado.map((r) => (
                  <tr key={r.id} className="border-b border-slate-200 dark:border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 text-sm font-mono font-medium">{r.codigoRma}</td>
                    <td className="py-3 text-sm">{r.fechaEnvioProveedor ? new Date(r.fechaEnvioProveedor).toLocaleString('es-EC') : '—'}</td>
                    <td className="py-3 text-sm">
                      <div className="font-medium">{r.productoNombre}</div>
                      {r.productoCodigo && <div className="text-xs text-slate-500">{r.productoCodigo}</div>}
                    </td>
                    <td className="py-3 text-sm font-mono">{r.numeroSerieImeiOriginal}</td>
                    <td className="py-3 text-sm">
                      <div>{r.proveedorNombre || '—'}</div>
                      {r.numeroFacturaCompraRef && <div className="text-xs text-slate-500">Fact. {r.numeroFacturaCompraRef}</div>}
                    </td>
                    <td className="py-3 text-sm">{r.motivoFalla || '—'}</td>
                    <td className="py-3 text-sm">{estadoBadge(r.estadoRma)}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => abrirResolucion(r)}
                        disabled = {r.estadoRma !== 'ENVIADO_PROVEEDOR'}
                        className="text-xs px-3 py-1.5 bg-blue-600/20 text-blue-400 rounded hover:bg-blue-600/40 border border-blue-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        ✅ Registrar Resolución
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {envioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setEnvioModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg m-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Enviar a Garantía Proveedor</h3>
              <button onClick={() => setEnvioModal(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white">&times;</button>
            </div>

            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">IMEI / Serie (escanear con pistola láser)</label>
              <input
                id="imei-input"
                autoFocus
                value={imei}
                onChange={handleImeiChange}
                onKeyDown={handleImeiChange}
                onBlur={handleImeiChange}
                placeholder="Ej: 351234567890123"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              {imeiLoading && <span className="text-xs text-sky-700 dark:text-sky-400 mt-1 block">Consultando...</span>}
            </div>

            {imeiData && (
              <div className="space-y-3">
                <div className="bg-slate-50 dark:bg-slate-950/50 p-3 rounded border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold mb-1">Datos precargados</div>
                  <div className="text-sm"><span className="text-slate-500">Producto:</span> {imeiData.nombre}</div>
                  <div className="text-sm"><span className="text-slate-500">Código:</span> {imeiData.codigo}</div>
                  <div className="text-sm"><span className="text-slate-500">Estado serie:</span> {imeiData.estadoSerie}</div>
                  <div className="text-sm"><span className="text-slate-500">Proveedor:</span> {imeiData.proveedor || '—'}</div>
                  <div className="text-sm"><span className="text-slate-500">Factura compra:</span> {imeiData.numeroFacturaCompra || '—'}</div>
                </div>
                <div className="mb-4">
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Motivo de la falla</label>
                  <textarea
                    value={motivoFalla}
                    onChange={(e) => setMotivoFalla(e.target.value)}
                    rows={3}
                    placeholder="Ej: Pantalla con líneas de fábrica / No enciende"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-y"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setEnvioModal(false)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-white">Cancelar</button>
                  <button onClick={registrarEnvio} disabled={registrando || !motivoFalla.trim()} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:opacity-50 transition-colors text-sm font-medium">
                    {registrando ? 'Registrando...' : 'Enviar a Garantía'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {resolucionModal && rmaSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setResolucionModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg m-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Registrar Resolución RMA</h3>
              <button onClick={() => setResolucionModal(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white">&times;</button>
            </div>

            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Código RMA</label>
              <div className="text-sm font-mono font-medium">{rmaSeleccionado.codigoRma}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">IMEI defectuoso</label>
              <div className="text-sm font-mono">{rmaSeleccionado.numeroSerieImeiOriginal}</div>
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tipo de resolución</label>
              <select
                value={resolucionTipo}
                onChange={(e) => setResolucionTipo(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">-- Seleccionar --</option>
                <option value="CAMBIO_UNIDAD_NUEVA">Cambio unidad nueva</option>
                <option value="REPARADO_MISMO_IMEI">Reparado (mismo IMEI)</option>
                <option value="NOTA_CREDITO">Nota de crédito</option>
                <option value="RECHAZADO">Rechazado por proveedor</option>
              </select>
            </div>

            {resolucionTipo === 'CAMBIO_UNIDAD_NUEVA' && (
              <div className="mb-4">
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">N° IMEI / Serie de reemplazo</label>
                <input
                  value={numeroSerieImeiNuevo}
                  onChange={(e) => setNumeroSerieImeiNuevo(e.target.value)}
                  placeholder="Nuevo IMEI entregado por el proveedor"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            )}
            {resolucionTipo === 'NOTA_CREDITO' && (
              <div className="mb-4">
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">N° Nota de Crédito</label>
                <input
                  value={numeroNotaCredito}
                  onChange={(e) => setNumeroNotaCredito(e.target.value)}
                  placeholder="Referencia de la nota de crédito"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            )}
            <div className="mb-4">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Observación de cierre</label>
              <textarea
                value={observacionCierre}
                onChange={(e) => setObservacionCierre(e.target.value)}
                rows={2}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded p-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-y"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setResolucionModal(false)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-white">Cancelar</button>
              <button onClick={registrarResolucion} disabled={resolviendo || !resolucionTipo} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-500 disabled:opacity-50 transition-colors text-sm font-medium">
                {resolviendo ? 'Resolviendo...' : 'Cerrar RMA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
