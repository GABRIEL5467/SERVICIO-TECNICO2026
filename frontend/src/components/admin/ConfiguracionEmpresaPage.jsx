import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:8888/api/configuracion/empresa';

export default function ConfiguracionEmpresa() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    axios.get(API, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => setForm(r.data)).catch(() => { setErr('Error cargando configuración'); setForm({}); });
  }, []);

  const save = async () => {
    try {
      const token = localStorage.getItem('token');
      const r = await axios.put(API, form, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      setForm(r.data);
      setMsg('Empresa configurada. Los comprobantes y reportes usan los datos registrados aquí.');
      setErr(null);
    } catch (e) {
      setErr(e.response?.data?.message || 'Error de validación');
      setMsg(null);
    }
  };

  if (!form) return <div className="p-6">Cargando...</div>;

  const upd = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">DATOS DE LA EMPRESA</p>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-900 dark:text-white">Configuración de la empresa</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Datos de identificación tributaria, numeración de comprobantes y parámetros por defecto. Esta información alimenta el RIDE, el XML y los reportes.</p>
        </div>
      </div>

      {msg && <div className="bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-300 border rounded-lg px-4 py-2 text-sm">✓ {msg}</div>}
      {err && <div className="bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-800/60 dark:text-red-300 border rounded-lg px-4 py-2 text-sm">{err}</div>}

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">①</span>Identificación de la empresa</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Razón social *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.razonSocial || ''} onChange={(e) => upd('razonSocial', e.target.value)} />
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Tal como consta en el RUC (para el XML y el RIDE).</p>
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Nombre comercial</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.nombreComercial || ''} onChange={(e) => upd('nombreComercial', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">RUC *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.ruc || ''} onChange={(e) => upd('ruc', e.target.value)} />
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">13 dígitos con dígito verificador válido.</p>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Dirección matriz *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.direccionMatriz || ''} onChange={(e) => upd('direccionMatriz', e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Dirección del establecimiento</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.direccionEstablecimiento || ''} onChange={(e) => upd('direccionEstablecimiento', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Teléfono</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.telefono || ''} onChange={(e) => upd('telefono', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Correo electrónico</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.correoElectronico || ''} onChange={(e) => upd('correoElectronico', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Régimen tributario</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.regimenTributario || ''} onChange={(e) => upd('regimenTributario', e.target.value)}>
              <option>CONTRIBUYENTE RÉGIMEN RIMPE</option>
              <option>RÉGIMEN GENERAL</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Contribuyente especial</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" placeholder="N.º de resolución (si aplica)" value={form.contribuyenteEspecial || ''} onChange={(e) => upd('contribuyenteEspecial', e.target.value)} />
          </div>
        </div>
      </div>

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">②</span>Facturación electrónica</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Establecimiento *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.establecimiento || ''} onChange={(e) => upd('establecimiento', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Punto de emisión *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.puntoEmision || ''} onChange={(e) => upd('puntoEmision', e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Ambiente SRI</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.ambienteSri || '2'} onChange={(e) => upd('ambienteSri', e.target.value)}>
              <option value="1">1 · Pruebas</option>
              <option value="2">2 · Producción</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500 dark:text-slate-400">Condición frente a retenciones SRI</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 border rounded-lg p-3 cursor-pointer bg-white border-slate-200 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white hover:border-emerald-500">
                <input type="radio" name="esAgenteRetencion" value="false" checked={!form.esAgenteRetencion} onChange={(e) => upd('esAgenteRetencion', false)} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500" />
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">NO · Régimen General / RIMPE</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">No retiene</div>
                </div>
              </label>
              <label className="flex items-start gap-3 border rounded-lg p-3 cursor-pointer bg-white border-slate-200 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white hover:border-emerald-500">
                <input type="radio" name="esAgenteRetencion" value="true" checked={form.esAgenteRetencion} onChange={(e) => upd('esAgenteRetencion', true)} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500" />
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">SI · Agente de Retención SRI</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Designado por el SRI</div>
                </div>
              </label>
            </div>
            <div className="mt-2">
              <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">N.º Resolución Agente de Retención</label>
              <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" placeholder="Opcional" value={form.resolucionAgenteRetencion || ''} onChange={(e) => upd('resolucionAgenteRetencion', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Obligado a llevar contabilidad</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.obligadoContabilidad || 'SI'} onChange={(e) => upd('obligadoContabilidad', e.target.value)}>
              <option>SI</option>
              <option>NO</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">Tarifa de IVA por defecto</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.tarifaIvaDefault || 15} onChange={(e) => upd('tarifaIvaDefault', e.target.value)}>
              <option value={15}>15%</option>
              <option value={5}>5%</option>
              <option value={0}>0%</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500 dark:text-slate-400">SBU vigente (USD) *</label>
            <input className="w-full bg-white border-slate-300 text-slate-900 focus:border-emerald-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 dark:focus:border-emerald-500 border rounded-lg px-3 py-2" value={form.sbuVigente || ''} onChange={(e) => upd('sbuVigente', e.target.value)} />
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Salario Básico Unificado para Ecuador (2026: $482).</p>
          </div>
        </div>
        <div className="bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/40 dark:border-sky-800/60 dark:text-sky-200 border rounded-lg px-4 py-2 text-sm">
          La numeración de facturas es automática y secuencial por establecimiento y punto de emisión. El tipo de emisión es normal (1).
        </div>
        <div className="flex gap-2">
          <button onClick={save} className="bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 font-medium">✓ Guardar configuración</button>
          <button onClick={() => { const token=localStorage.getItem('token'); axios.get(API,{headers:token?{Authorization:`Bearer ${token}`}:{}}).then((r)=>setForm(r.data)); }} className="bg-white border-slate-300 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 border rounded-lg px-4 py-2 font-medium">↻ Descartar cambios</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-900 dark:text-white mb-1">ⓘ Datos que se usan en los comprobantes</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Razón social, RUC, establecimiento, punto de emisión y ambiente alimentan los RIDE y XML.</p>
        </div>
        <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-900 dark:text-white mb-1">⚠ Alcance tributario</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cálculo de IVA 15% y generación de RIDE/XML según normativa SRI 2026.</p>
        </div>
        <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-900 dark:text-white mb-1">📋 Respaldo de la información</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Datos almacenados en MySQL 8 y respaldados automáticamente cada día a las 7:00 PM en carpeta local y en Google Drive desde Herramientas.</p>
        </div>
      </div>
    </div>
  );
}
