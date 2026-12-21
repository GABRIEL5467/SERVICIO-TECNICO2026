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
      window.location.href = '/login';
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
  pdfRecepcion: (id) => api.get(`/ordenes/${id}/pdf`, { responseType: 'blob' }),
  enviarPdf: (id) => api.post(`/ordenes/${id}/enviar-pdf`),
  buscarCliente: (cedula) => api.get('/ordenes/cliente/buscar', { params: { cedula } }),
};

export const repuestosAPI = {
  listar: () => api.get('/repuestos'),
  obtener: (id) => api.get(`/repuestos/${id}`),
  crear: (data) => api.post('/repuestos', data),
  actualizar: (id, data) => api.put(`/repuestos/${id}`, data),
};

export const proformasAPI = {
  listar: () => api.get('/proformas'),
  obtener: (id) => api.get(`/proformas/${id}`),
  listarPorOrden: (ordenId) => api.get(`/proformas/orden/${ordenId}`),
  crear: (data) => api.post('/proformas', data),
  aprobar: (id) => api.put(`/proformas/${id}/aprobar`),
  rechazar: (id) => api.put(`/proformas/${id}/rechazar`),
  eliminar: (id) => api.delete(`/proformas/${id}`),
  pdfProforma: (id) => api.get(`/proformas/${id}/pdf`, { responseType: 'blob' }),
};

export const reportesAPI = {
  resumen: () => api.get('/reportes/resumen'),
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

export const diagnosticoIA = {
  generar: (data) => api.post('/diagnostico-ia/generar', data),
};

export default api;
