import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { nominaAPI } from '../../services/api';

const fmt = (v) => (Number(v || 0)).toFixed(2);

export default function RolPagoVistaPreviaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rol, setRol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await nominaAPI.obtenerRol(id);
        setRol(res.data);
      } catch (e) {
        setError('No se pudo cargar el rol de pago');
      } finally { setLoading(false); }
    })();
  }, [id]);

  useEffect(() => {
    const onBeforePrint = () => {
      const html = document.documentElement;
      const wasDark = html.classList.contains('dark');
      html.setAttribute('data-was-dark', wasDark);
      html.classList.remove('dark');
      document.body.style.backgroundColor = '#ffffff';
    };
    const onAfterPrint = () => {
      const html = document.documentElement;
      if (html.getAttribute('data-was-dark') === 'true') {
        html.classList.add('dark');
      }
      html.removeAttribute('data-was-dark');
      document.body.style.backgroundColor = '';
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando...</div>;
  if (error || !rol) return <div className="min-h-screen flex items-center justify-center text-rose-500">{error || 'Sin datos'}</div>;

  const mensualizado = Number(rol.decimoTerceroRol || 0) > 0 || Number(rol.decimoCuartoRol || 0) > 0 || Number(rol.fondosReservaRol || 0) > 0;
  const fondosProvision = mensualizado ? 0 : Number(rol.fondosReservaRol || 0);
  const provDt = mensualizado ? 0 : Number(rol.provisionDecimoTercero || 0);
  const provDc = mensualizado ? 0 : Number(rol.provisionDecimoCuarto || 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-6 px-4 print:!bg-white print:min-h-0 print:p-0">
      <div className="print:hidden max-w-[820px] mx-auto mb-4 flex items-center justify-between">
        <button onClick={() => navigate('/contabilidad/nomina')} className="text-sm text-slate-700 dark:text-slate-200 hover:text-slate-900">← Volver a Nómina</button>
        <button onClick={() => window.print()} className="bg-emerald-700 hover:bg-emerald-600 text-white px-5 py-2 rounded-lg font-medium shadow">🖨️ Imprimir / Guardar como PDF</button>
        <span />
      </div>
      <div className="w-full max-w-[760px] mx-auto bg-white text-slate-900 p-10 rounded-xl shadow-lg dark:ring-1 dark:ring-slate-800 print:!shadow-none print:!ring-0 print:!rounded-none print:!max-w-none print:!w-full print:px-10 print:py-8">
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="text-lg font-bold text-slate-900">{rol.empresaRazonSocial || 'SOPORTE COMSOFT'}</div>
            <div className="text-xs text-slate-500">RUC: {rol.empresaRuc || ''}</div>
            <div className="text-xs text-slate-500">{rol.empresaDireccion || 'Amaguaña - Quito, Ecuador'}</div>
            <div className="text-xs text-slate-500">{rol.empresaTelefono}{rol.empresaCorreo ? ' · ' + rol.empresaCorreo : ''}</div>
          </div>
          <div className="text-right">
            <span className="inline-block bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">ROL DE PAGOS</span>
            <div className="text-base font-bold mt-1">{rol.periodoMes}</div>
            <div className="text-xs text-slate-500">Emitido: {new Date().toLocaleDateString('es-EC')}</div>
            <span className="inline-block mt-1 bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded">CONTABILIZADO</span>
          </div>
        </div>
        <div className="border-b border-slate-200 mb-4" />

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-600 mb-2">COLABORADOR</div>
            <div className="text-sm font-bold text-slate-900 mb-1">{rol.empleadoNombre}</div>
            <div className="text-xs text-slate-500">Cédula: {rol.empleadoCedula}</div>
            <div className="text-xs text-slate-500">Cargo: —</div>
          </div>
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-600 mb-2">PERÍODO LABORAL</div>
            <div className="text-xs text-slate-500">Días trabajados: 30</div>
            <div className="text-xs text-slate-500">Fecha de ingreso: —</div>
            <div className="text-xs text-slate-500">Sueldo base mensual: $ {fmt(rol.sueldoGanado)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-600 mb-2">INGRESOS</div>
            <div className="flex justify-between text-xs mb-1"><span>Sueldo del período</span><span>$ {fmt(rol.sueldoGanado)}</span></div>
            {Number(rol.horasExtrasBonos || 0) > 0 && <div className="flex justify-between text-xs mb-1"><span>Horas extras / Otros ingresos gravados</span><span>$ {fmt(rol.horasExtrasBonos)}</span></div>}
            {Number(rol.decimoTerceroRol || 0) > 0 && <div className="flex justify-between text-xs mb-1"><span>Décimo tercero</span><span>$ {fmt(rol.decimoTerceroRol)}</span></div>}
            {Number(rol.decimoCuartoRol || 0) > 0 && <div className="flex justify-between text-xs mb-1"><span>Décimo cuarto</span><span>$ {fmt(rol.decimoCuartoRol)}</span></div>}
            {Number(rol.fondosReservaRol || 0) > 0 && <div className="flex justify-between text-xs mb-1"><span>Fondos de reserva</span><span>$ {fmt(rol.fondosReservaRol)}</span></div>}
            <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between text-sm font-bold"><span>Total de ingresos</span><span>$ {fmt(rol.totalIngresos)}</span></div>
          </div>
          <div className="border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-600 mb-2">DESCUENTOS</div>
            <div className="flex justify-between text-xs mb-1"><span>Aporte personal IESS (9,45%)</span><span>$ {fmt(rol.aportePersonalIess)}</span></div>
            <div className="flex justify-between text-xs mb-1"><span>Retención de impuesto a la renta</span><span>$ 0.00</span></div>
            {Number(rol.anticiposPrestamos || 0) > 0 && <div className="flex justify-between text-xs mb-1"><span>Anticipos / Otros descuentos</span><span>$ {fmt(rol.anticiposPrestamos)}</span></div>}
            <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between text-sm font-bold"><span>Total de descuentos</span><span>$ {fmt(rol.totalEgresos)}</span></div>
          </div>
        </div>

        <div className="flex justify-end mb-4">
          <div className="w-1/2 bg-white dark:bg-slate-900 text-slate-900 dark:text-white print:!bg-white dark:bg-slate-900 print:!text-slate-900 dark:text-white rounded-xl px-5 py-3 flex justify-between items-center font-bold">
            <span>NETO A PAGAR</span><span>$ {fmt(rol.liquidoAPagar)}</span>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 mb-4">
          <div className="text-xs font-bold text-emerald-600 mb-2">PROVISIONES Y APORTES DEL EMPLEADOR</div>
          <div className="grid grid-cols-2 text-xs font-semibold text-slate-500 border-b border-slate-200 pb-1 mb-1"><span>CONCEPTO</span><span className="text-right">VALOR</span></div>
          <div className="flex justify-between text-xs mb-1"><span>Aporte patronal IESS (11,15%)</span><span>$ {fmt(rol.aportePatronalIess)}</span></div>
          <div className="flex justify-between text-xs mb-1"><span>Contribución IECE y SECAP (1%)</span><span>$ {fmt(rol.ieceSecap)}</span></div>
          <div className="flex justify-between text-xs mb-1"><span>Fondo de reserva (8,33%)</span><span>$ {fmt(fondosProvision)}</span></div>
          <div className="flex justify-between text-xs mb-1"><span>Décimo tercero (provisión 1/12)</span><span>$ {fmt(provDt)}</span></div>
          <div className="flex justify-between text-xs mb-1"><span>Décimo cuarto (provisión 1/12 del SBU)</span><span>$ {fmt(provDc)}</span></div>
          <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between text-sm font-bold"><span>Costo total para el empleador</span><span>$ {fmt(Number(rol.totalIngresos) + Number(rol.aportePatronalIess) + Number(rol.ieceSecap) + fondosProvision + provDt + provDc)}</span></div>
        </div>

        <div className="grid grid-cols-2 gap-8 mt-8 mb-4">
          <div className="text-center"><div className="border-t border-slate-400 pt-1 text-xs text-slate-500">Firma del empleador</div></div>
          <div className="text-center"><div className="border-t border-slate-400 pt-1 text-xs text-slate-500">Recibí conforme — {rol.empleadoNombre}</div></div>
        </div>
        <div className="text-[10px] text-slate-600 dark:text-slate-400 text-center mt-4">Documento de control interno. Los valores son referenciales...</div>
      </div>
    </div>
  );
}
