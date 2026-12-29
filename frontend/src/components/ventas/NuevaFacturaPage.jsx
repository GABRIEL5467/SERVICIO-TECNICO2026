import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { clientesAPI, repuestosAPI, facturaAPI } from '../../services/api';

export default function NuevaFacturaPage() {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [clienteQ, setClienteQ] = useState('');
  const [clienteSel, setClienteSel] = useState(null);
  const [showCli, setShowCli] = useState(false);
  const [items, setItems] = useState([{ desc: '', productoId: null, tipo: 'BIEN', cant: 1, pu: 0, descuento: 0, iva: 15, imei: '', search: '', series: [] }]);
  const [formaPago, setFormaPago] = useState('01');
  const [condicionPagoPos, setCondicionPagoPos] = useState('CONTADO');
  const [plazoMeses, setPlazoMeses] = useState(3);
  const [entradaInicial, setEntradaInicial] = useState(0);
  const [porcentajeInteres, setPorcentajeInteres] = useState(3.76);
  const [observaciones, setObservaciones] = useState('');
  const [emitiendo, setEmitiendo] = useState(false);
  const [fechaEmision, setFechaEmision] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    clientesAPI.listar('').then((r) => setClientes(Array.isArray(r.data) ? r.data : (r.data?.content || []))).catch(()=>{});
    repuestosAPI.listar().then((r)=>setProductos(Array.isArray(r.data)?r.data:(r.data?.content||[]))).catch(()=>{});
  }, []);

  const filteredClientes = useMemo(() => clientes.filter((c) => {
    const q = clienteQ.toLowerCase();
    return !q || (c.nombre||'').toLowerCase().includes(q) || (c.numeroIdentificacion||'').includes(q);
  }), [clientes, clienteQ]);

  const subtotal = items.reduce((a, i) => a + i.cant * i.pu - i.descuento, 0);
  const iva = items.reduce((a, i) => a + (i.cant * i.pu - i.descuento) * (i.iva / 100), 0);
  const totalContado = subtotal + iva;

  let cuotaMensual = 0;
  let interesTotal = 0;
  let totalConInteres = totalContado;
  if (condicionPagoPos === 'CREDITO') {
    const saldoFinanciar = Math.max(0, totalContado - entradaInicial);
    const i = porcentajeInteres / 100;
    const n = plazoMeses;
    cuotaMensual = n > 0 ? saldoFinanciar * (i / (1 - Math.pow(1 + i, -n))) : 0;
    interesTotal = cuotaMensual * n - saldoFinanciar;
    totalConInteres = totalContado + interesTotal;
  }

  const handleEmitir = async () => {
    if (items.length === 0) return alert('Agregue al menos un ítem');
    setEmitiendo(true);
    try {
      const cliente = clienteSel || { id: null, nombre: 'Consumidor Final', numeroIdentificacion: '9999999999999', tipoIdentificacion: '07', telefono: '', email: '' };
      if (condicionPagoPos === 'CREDITO' && cliente.numeroIdentificacion === '9999999999999') return setEmitiendo(false) || alert('No se permite venta a Crédito para Consumidor Final');
      const payload = {
        tipoIdentificacion: cliente.tipoIdentificacion || '07',
        numeroIdentificacion: cliente.numeroIdentificacion || '9999999999999',
        nombreCliente: cliente.nombre || 'Consumidor Final',
        telefono: cliente.telefono || '',
        email: cliente.email || '',
        formaPagoSri: formaPago,
        condicionPago: condicionPagoPos,
        abonoInicial: condicionPagoPos === 'CREDITO' ? entradaInicial : null,
        plazoMeses: condicionPagoPos === 'CREDITO' ? plazoMeses : null,
        numeroCuotas: condicionPagoPos === 'CREDITO' ? plazoMeses : null,
        porcentajeInteres: condicionPagoPos === 'CREDITO' ? porcentajeInteres : null,
        numeroComprobanteTransferencia: formaPago === '20' ? null : null,
        bancoOrigenTransferencia: null,
        montoTransferencia: 0,
        items: items.map((it) => ({
          productoId: it.productoId || null,
          codigoProducto: it.productoId ? (productos.find(p=>String(p.id)===it.productoId)?.codigo||'') : 'LIBRE',
          descripcion: it.desc || '',
          cantidad: it.cant,
          precioUnitarioSinIva: it.pu,
          descuentoUsd: it.descuento,
          seriesImeis: it.imei ? [it.imei] : [],
        })),
        ordenServicioId: null,
        proformaId: null,
        usuarioEmisor: '',
        observaciones,
      };
      const res = await facturaAPI.emitir(payload);
      setEmitiendo(false);
      const id = res.data?.id || res.data?.facturaId;
      if (id) {
        const pdfRes = await api.get(`/facturas/${id}/pdf`, { responseType: 'blob' });
        if (pdfRes.data.type !== 'application/pdf') {
          const texto = await pdfRes.data.text();
          alert('Error descargando PDF: ' + texto);
          return;
        }
        const url = window.URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
        window.open(url, '_blank');
      }
      navigate('/facturas');
    } catch (e) {
      setEmitiendo(false);
      alert(e.response?.data?.message || 'Error al emitir factura');
    }
  };

  const updateItem = (idx, patch) => setItems((prev) => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));

  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Nueva factura de venta</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Complete los datos del cliente y los ítems. El IVA (15 %, 5 % o 0 %) y los totales se calculan automáticamente.</p>
        </div>
        <button onClick={() => navigate('/facturas')} className="text-sm text-slate-600 dark:text-slate-300">← Volver</button>
      </div>

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">①</span>Datos del comprobante</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><label className="text-xs text-slate-500 dark:text-slate-400">Fecha de emisión *</label><input type="date" className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={fechaEmision} onChange={(e)=>setFechaEmision(e.target.value)} /></div>
          <div><label className="text-xs text-slate-500 dark:text-slate-400">Forma de pago *</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={formaPago} onChange={(e)=>setFormaPago(e.target.value)}>
              <option value="01">Efectivo</option>
              <option value="20">Transferencia / Otros</option>
              <option value="16">Tarjeta de Débito</option>
              <option value="19">Tarjeta de Crédito</option>
            </select></div>
          <div><label className="text-xs text-slate-500 dark:text-slate-400">Condición de pago</label>
            <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={condicionPagoPos} onChange={(e)=>setCondicionPagoPos(e.target.value)}>
              <option value="CONTADO">Contado</option>
              <option value="CREDITO">Crédito Directo</option>
            </select></div>
        </div>
        <div className="relative">
          <label className="text-xs text-slate-500 dark:text-slate-400">Cliente *</label>
          <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={clienteSel ? clienteSel.nombre : clienteQ} onChange={(e)=>{setClienteSel(null); setClienteQ(e.target.value); setShowCli(true);}} onFocus={()=>setShowCli(true)} onBlur={()=>setTimeout(()=>setShowCli(false),150)} placeholder="Buscar por nombre o cédula/RUC..." />
          {showCli && filteredClientes.length>0 && (
            <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow">
              {filteredClientes.map((c)=>(
                <div key={c.id} onClick={()=>{setClienteSel(c); setShowCli(false);}} className="px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-sm">
                  {c.nombre} — {c.numeroIdentificacion}
                </div>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400">{clienteSel ? `${clienteSel.numeroIdentificacion} · ${clienteSel.telefono||'—'} · ${clienteSel.email||'—'}` : 'Seleccione un cliente para mostrar su identificación y correo.'}</p>
      </div>

      {condicionPagoPos === 'CREDITO' && (
        <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Financiamiento (Crédito Directo)</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Plazo (meses)</label>
              <select className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" value={plazoMeses} onChange={(e)=>setPlazoMeses(parseInt(e.target.value)||3)}>
                <option value={3}>3 meses</option><option value={6}>6 meses</option><option value={9}>9 meses</option><option value={12}>12 meses</option><option value={18}>18 meses</option><option value={24}>24 meses</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Entrada / Abono Inicial ($)</label>
              <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" type="number" value={entradaInicial} onChange={(e)=>setEntradaInicial(parseFloat(e.target.value)||0)} />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Interés Mensual (%)</label>
              <input className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" type="number" value={porcentajeInteres} onChange={(e)=>setPorcentajeInteres(parseFloat(e.target.value)||3.76)} step="0.01" />
            </div>
            <div className="flex items-end">
              <div className="text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400">Cuota mensual</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">${cuotaMensual.toFixed(2)}</div>
              </div>
            </div>
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
            <div>Saldo a financiar: ${Math.max(0, totalContado - entradaInicial).toFixed(2)}</div>
            <div>Interés total: ${interesTotal.toFixed(2)}</div>
            <div>Total crédito: ${totalConInteres.toFixed(2)}</div>
          </div>
        </div>
      )}

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">②</span>Detalle de bienes y servicios</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-slate-500 dark:text-slate-400 text-xs">
            <th className="text-left py-2">PRODUCTO / DESCRIPCIÓN</th><th>TIPO</th><th>CANT.</th><th>P. UNITARIO</th><th>DESCUENTO</th><th>IVA</th><th>TOTAL</th><th></th>
          </tr></thead>
          <tbody>
            {items.map((it, idx) => {
              const filtered = productos.filter((p) => {
                const q = (it.search||'').toLowerCase();
                if (!q) return true;
                return (p.codigo||'').toLowerCase().includes(q) || (p.nombre||'').toLowerCase().includes(q) || (p.descripcion||'').toLowerCase().includes(q);
              });
              return (
                <tr key={idx} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2">
                    <select className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" value={it.productoId ? it.productoId : 'libre'} onChange={async (e)=>{ const v=e.target.value; if(v==='libre'){ updateItem(idx,{productoId:null, desc:'Ítem libre', search:'', tipo:'SERVICIO', series:[]}); } else { const p=productos.find(x=>String(x.id)===v); if(p){ updateItem(idx,{productoId:p.id, desc:p.nombre||p.descripcion, search:'', pu:p.precioVentaSinIva||p.precioVenta||0, iva:p.tarifaIva||15, tipo:'BIEN', series:[]}); try { const r = await (await fetch(`http://localhost:8888/api/inventario/productos/${p.id}/series-disponibles`, { headers:{Authorization:`Bearer ${localStorage.getItem('token')}`} })).json(); updateItem(idx,{series: Array.isArray(r)?r:[]}); } catch(e){} } } }}>
                      <option value="libre">Ítem libre (sin producto)</option>
                      {productos.map((p)=>(<option key={p.id} value={p.id}>{p.codigo} — {p.nombre||p.descripcion}</option>))}
                    </select>
                    {!it.productoId && (
                      <input className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" placeholder="Escribe la descripción del bien o servicio..." value={it.desc==='Ítem libre'?'':it.desc} onChange={(e)=>updateItem(idx,{desc:e.target.value||'Ítem libre'})} />
                    )}
                    {it.series && it.series.length>0 && (
                      <select className="mt-1 w-full bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1 text-xs" value={it.imei||''} onChange={(e)=>updateItem(idx,{imei:e.target.value})}>
                        <option value="">Seleccione IMEI/Serie</option>
                        {it.series.map((s)=>(<option key={s.id||s.numeroSerie} value={s.numeroSerie||s.imei}>{s.numeroSerie||s.imei}</option>))}
                      </select>
                    )}
                  </td>
                  <td><select className="bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1" value={it.tipo} onChange={(e)=>updateItem(idx,{tipo:e.target.value})}><option>BIEN</option><option>SERVICIO</option></select></td>
                  <td><input type="number" className="w-16 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1" value={it.cant} onChange={(e)=>updateItem(idx,{cant:+e.target.value})} /></td>
                  <td><input type="number" className="w-20 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1" value={it.pu} onChange={(e)=>updateItem(idx,{pu:+e.target.value})} /></td>
                  <td><input type="number" className="w-20 bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1" value={it.descuento} onChange={(e)=>updateItem(idx,{descuento:+e.target.value})} /></td>
                  <td><select className="bg-white border-slate-300 dark:bg-slate-950 dark:border-slate-700 border rounded px-2 py-1" value={it.iva} onChange={(e)=>updateItem(idx,{iva:+e.target.value})}><option value={15}>15</option><option value={5}>5</option><option value={0}>0</option></select></td>
                  <td className="text-right">{((it.cant*it.pu-it.descuento)*(1+it.iva/100)).toFixed(2)}</td>
                  <td><button onClick={()=>setItems(items.filter((_,i)=>i!==idx))} className="text-red-500">×</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button onClick={()=>setItems([...items,{desc:'',productoId:null,tipo:'BIEN',cant:1,pu:0,descuento:0,iva:15,imei:'',search:''}])} className="text-sm text-emerald-600 dark:text-emerald-400">+ Agregar ítem</button>
      </div>

      <div className="bg-white border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white"><span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded mr-2">③</span>Información adicional</h2>
        <textarea className="w-full bg-white border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 border rounded-lg px-3 py-2" placeholder="Observaciones..." rows={3} value={observaciones} onChange={(e)=>setObservaciones(e.target.value)}></textarea>
        <div className="bg-slate-900 text-white rounded-xl p-4 flex justify-between items-center">
          <span className="font-bold">Total a pagar</span>
          <span className="text-2xl font-bold">${totalConInteres.toFixed(2)}</span>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
          <div>Subtotal (base imponible): ${subtotal.toFixed(2)}</div>
          <div>IVA: ${iva.toFixed(2)}</div>
      {condicionPagoPos === 'CREDITO' && (
            <>
              <div>Saldo a financiar: ${Math.max(0, totalContado - entradaInicial).toFixed(2)}</div>
              <div>Interés total (3.76% mensual): ${interesTotal.toFixed(2)}</div>
              <div>Cuota mensual: ${cuotaMensual.toFixed(2)} × ${plazoMeses} meses</div>
            </>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={handleEmitir} disabled={emitiendo} className="bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 font-medium w-full">{emitiendo ? 'Emitiendo...' : '✓ Emitir factura'}</button>
          <button onClick={()=>navigate('/facturas')} className="text-slate-600 dark:text-slate-300">Cancelar</button>
        </div>
      </div>
    </div>
  );
}
