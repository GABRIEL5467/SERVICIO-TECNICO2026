import axios from 'axios';

const API_BASE_URL = 'http://localhost:8888/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  },
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
};

export const ordenesAPI = {
  listar: () => api.get('/ordenes'),
  obtener: (id) => api.get(`/ordenes/${id}`),
  crear: (data) => api.post('/ordenes', data),
  editar: (id, data) => api.put(`/ordenes/${id}`, data),
  eliminar: (id) => api.delete(`/ordenes/${id}`),
  actualizarEstado: (id, estado) => api.put(`/ordenes/${id}/estado`, null, { params: { estado } }),
  pdfRecepcion: (id) => `${API_BASE_URL}/pdf/recepcion/${id}`,
  enviarPdf: (id) => api.post(`/ordenes/${id}/enviar-pdf`),
  buscarCliente: (cedula) => api.get('/ordenes/cliente/buscar', { params: { cedula } }),
};

export const repuestosAPI = {
  listar: () => api.get('/repuestos'),
  obtener: (id) => api.get(`/repuestos/${id}`),
  crear: (data) => api.post('/repuestos', data),
  actualizar: (id, data) => api.put(`/repuestos/${id}`, data),
  eliminar: (id) => api.delete(`/repuestos/${id}`),
  buscarPorNombre: (nombre) => api.get('/repuestos/buscar-por-nombre', { params: { nombre } }),
};

export const proformasAPI = {
  listar: () => api.get('/proformas'),
  obtener: (id) => api.get(`/proformas/${id}`),
  listarPorOrden: (ordenId) => api.get(`/proformas/orden/${ordenId}`),
  crear: (data) => api.post('/proformas', data),
  aprobar: (id) => api.put(`/proformas/${id}/aprobar`),
  aprobarConSeries: (id, data) => api.put(`/proformas/${id}/aprobar-con-series`, data),
  rechazar: (id) => api.put(`/proformas/${id}/rechazar`),
  eliminar: (id) => api.delete(`/proformas/${id}`),
  pdfProforma: (id) => `${API_BASE_URL}/pdf/proforma/${id}`,
};

export const reportesAPI = {
  resumen: () => api.get('/reportes/resumen'),
  comisionesTecnicos: (fechaInicio, fechaFin, porcentaje) => api.get('/reportes/comisiones-tecnicos', { params: { fechaInicio, fechaFin, porcentaje } }),
};

export const dashboardAPI = {
  stats: () => api.get('/dashboard/stats'),
};

export const toolsAPI = {
  backup: () => api.get('/tools/backup', { responseType: 'blob' }),
  restore: (archivo) => {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return api.post('/tools/restore', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const usuariosAPI = {
  listar: () => api.get('/usuarios'),
  obtener: (id) => api.get(`/usuarios/${id}`),
  crear: (data) => api.post('/usuarios', data),
  actualizar: (id, data) => api.put(`/usuarios/${id}`, data),
  eliminar: (id) => api.delete(`/usuarios/${id}`),
  cambiarEstado: (id, activo) => api.patch(`/usuarios/${id}/estado`, null, { params: { activo } }),
};

export const clientesAPI = {
  listar: (q) => api.get('/clientes', { params: { q } }),
  obtener: (id) => api.get(`/clientes/${id}`),
  historial360: (id) => api.get(`/clientes/${id}/historial-360`),
  crear: (data) => api.post('/clientes', data),
};

export const carteraAPI = {
  resumen: () => api.get('/cartera/resumen'),
  abonos: (facturaId) => api.get(`/cartera/facturas/${facturaId}/abonos`),
  cuotas: (facturaId) => api.get(`/cartera/facturas/${facturaId}/cuotas`),
  registrarAbono: (facturaId, data) => api.post(`/cartera/facturas/${facturaId}/abonos`, data),
  pdfAbono: (abonoId) => `${API_BASE_URL}/cartera/abonos/${abonoId}/pdf`,
  corteCaja: (fecha) => api.get('/cartera/corte-caja', { params: { fecha } }),
  corteCajaGuardar: (fecha, efectivoContado, observaciones) =>
    api.post('/cartera/corte-caja', null, { params: { fecha, efectivoContado, observaciones } }),
  corteCajaPdf: (fecha, efectivoContado, observaciones) =>
    `${API_BASE_URL}/cartera/corte-caja/pdf?fecha=${encodeURIComponent(fecha)}&efectivoContado=${encodeURIComponent(efectivoContado || '0.00')}${observaciones ? '&observaciones=' + encodeURIComponent(observaciones) : ''}`,
  cierres: () => api.get('/cartera/cierres'),
};

export const gastosAPI = {
  listar: (fechaInicio, fechaFin) => api.get('/gastos', { params: { fechaInicio, fechaFin } }),
  crear: (data) => api.post('/gastos', data),
  eliminar: (id) => api.delete(`/gastos/${id}`),
};

export const diagnosticoIA = {
  generar: (data) => api.post('/diagnostico-ia/generar', data),
};

export const iaAPI = {
  leerEtiqueta: (data) => api.post('/ia/leer-etiqueta', data),
  analizarOrden: (data) => api.post('/ia/analizar-orden', data),
  buscarAntecedentes: (data, config) => api.post('/ia/buscar-antecedentes', data, config),
  analistaNegocio: (data) => api.post('/ia/analista-negocio', data),
  controlCalidad: (data) => api.post('/ia/control-calidad', data),
  escanearFactura: (data) => api.post('/ia/escanear-factura', data),
  leerTransferencia: (data) => api.post('/ia/leer-transferencia', data),
  parsearOrdenVoz: (data) => api.post('/ia/parsear-orden-voz', data),
  redactarCobranza: (data) => api.post('/ia/redactar-cobranza', data),
  evaluarGarantia: (data) => api.post('/ia/evaluar-garantia', data),
};

export const contabilidadAPI = {
  listarPlanCuentas: (buscar, tipo) => api.get('/contabilidad/plan-cuentas', { params: { buscar, tipo } }),
  crearCuenta: (data) => api.post('/contabilidad/plan-cuentas', data),
  contabilizarFactura: (facturaId) => api.post(`/contabilidad/contabilizar-factura/${facturaId}`),
  listarAsientos: (buscar, origen, desde, hasta) => api.get('/contabilidad/asientos', { params: { buscar, origen, desde, hasta } }),
  obtenerAsiento: (id) => api.get(`/contabilidad/asientos/${id}`),
  crearAsientoManual: (data) => api.post('/contabilidad/asientos-manuales', data),
  reporte: (tipo, desde, hasta) => api.get(`/contabilidad/reportes/${tipo}`, { params: { desde, hasta } }),
  reportePdf: (tipo, desde, hasta) => `${API_BASE_URL}/contabilidad/reportes/${tipo}/pdf?${new URLSearchParams({ desde: desde || '', hasta: hasta || '' }).toString()}`,

  periodosAPI: {
    listar: () => api.get('/contabilidad/periodos'),
    cerrar: (periodo, data) => api.post(`/contabilidad/periodos/${periodo}/cerrar`, data),
    reabrir: (periodo, data) => api.post(`/contabilidad/periodos/${periodo}/reabrir`, data),
    cierreAnual: (anio, data) => api.post(`/contabilidad/cierre-anual/${anio}`, data),
  },

  retencionesAPI: {
    listar: (buscar, estado, tipo, desde, hasta) => api.get('/contabilidad/retenciones', { params: { buscar, estado, tipo, desde, hasta } }),
    registrar: (data) => api.post('/contabilidad/retenciones', data),
    anular: (id) => api.post(`/contabilidad/retenciones/${id}/anular`),
  },

  tesoreriaAPI: {
listar: (buscar, tipo, estado, desde, hasta, medio) => 
              api.get('/tesoreria/movimientos', { params: { buscar, tipo, estado, desde, hasta, medio } }),
    registrar: (data) => api.post('/tesoreria/movimientos', data),
    anular: (id) => api.post(`/tesoreria/movimientos/${id}/anular`),
  },

  nominaAPI: {
    listarEmpleados: (buscar) => api.get('/nomina/empleados', { params: { buscar } }),
    crearEmpleado: (data) => api.post('/nomina/empleados', data),
    listarRoles: (periodoMes, estado) => api.get('/nomina/roles', { params: { periodoMes, estado } }),
    obtenerRol: (id) => api.get(`/nomina/roles/${id}`),
    procesarEmpleado: (data) => api.post('/nomina/procesar-empleado', data),
    procesarMes: (periodoMes) => api.post('/nomina/procesar-mes', { periodoMes }),
    marcarPagado: (id) => api.post(`/nomina/roles/${id}/pagar`),
    pdfRol: (id) => `${API_BASE_URL}/nomina/roles/${id}/pdf`,
  },

  notasCreditoAPI: {
    emitir: (data) => api.post('/notas-credito/emitir', data),
    listar: (buscar, desde, hasta) => api.get('/notas-credito', { params: { buscar, desde, hasta } }),
    obtener: (id) => api.get(`/notas-credito/${id}`),
    pdf: (id) => api.get(`/notas-credito/${id}/pdf`, { responseType: 'blob' }),
    anular: (id, usuario) => api.post(`/notas-credito/${id}/anular`, null, { params: { usuario } }),
  },
};

export const retencionesAPI = contabilidadAPI.retencionesAPI;
export const tesoreriaAPI = contabilidadAPI.tesoreriaAPI;
export const periodosAPI = contabilidadAPI.periodosAPI;
export const nominaAPI = contabilidadAPI.nominaAPI;
export const notasCreditoAPI = contabilidadAPI.notasCreditoAPI;

export const facturaAPI = {
  emitir: (data) => api.post('/facturas', data),
  listar: () => api.get('/facturas'),
  obtener: (id) => api.get(`/facturas/${id}`),
  pdf: (id) => `${API_BASE_URL}/facturas/${id}/pdf`,
  anular: (id) => api.delete(`/facturas/${id}`),
};

export const postventaAPI = {
  resumen: () => api.get('/postventa/mantenimiento-preventivo/resumen'),
  listado: (meses) => api.get('/postventa/mantenimiento-preventivo/listado', { params: { meses } }),
  generarRecordatorio: (data) => api.post('/postventa/mantenimiento-preventivo/generar-recordatorio', data),
  marcarEnviado: (ordenId) => api.post(`/postventa/mantenimiento-preventivo/marcar-enviado/${ordenId}`),
  descartar: (ordenId) => api.post(`/postventa/mantenimiento-preventivo/descartar/${ordenId}`),
};

export const rmaAPI = {
  buscarImei: (imei) => api.get(`/rma/buscar-imei/${encodeURIComponent(imei)}`),
  registrarEnvio: (data) => api.post('/rma/registrar-envio', data),
  resolver: (id, data) => api.post(`/rma/${id}/resolver`, data),
  listado: () => api.get('/rma'),
};

export const inventarioAPI = {
  ingresoMasivoFactura: (data) => api.post('/inventario/ingreso-masivo-factura', data),
  ingresarFactura: (data) => api.post('/inventario/ingresar-factura', data),
  seriesDisponibles: (productoId) => api.get(`/inventario/productos/${productoId}/series-disponibles`),
  buscarSerie: (codigo, productoId) => api.get('/inventario/series/buscar', { params: { codigo, productoId } }),
  buscarSerieImei: (codigo) => api.get('/inventario/series/buscar-imai', { params: { codigo } }),
  escanear: (termino) => api.get('/inventario/pos/escanear', { params: { termino } }),
  agregarSeries: (productoId, numerosSerie) => api.post(`/inventario/productos/${productoId}/series`, { numerosSerie }),
  siguienteCodigo: () => api.get('/inventario/siguiente-codigo'),
  listarFacturasCompra: () => api.get('/inventario/facturas-compra'),
  anularFacturaCompra: (id) => api.delete(`/inventario/facturas-compra/${id}`),
};

export default api;
