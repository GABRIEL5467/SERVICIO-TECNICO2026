import { useState, useEffect } from 'react';
import { carteraAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { fetchPdfBlob } from '../utils/pdfDownloader';
import { viewPdf } from '../hooks/usePdf';

const fmt = (v) => `$${Number(v || 0).toFixed(2)}`;
const fechaLabel = (iso) => {
  if (!iso) return '-';
  try { return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return String(iso); }
};

export default function CierresCajaPage() {
  const { user } = useAuth();
  const [cierres, setCierres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [abriendoPdf, setAbriendoPdf] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const r = await carteraAPI.cierres();
        const lista = Array.isArray(r?.data) ? r.data : (Array.isArray(r?.data?.cierres) ? r.data.cierres : []);
        if (mounted) setCierres(lista);
      } catch (e) {
        if (mounted) setError(e?.response?.data?.message || e?.message || 'No se pudieron cargar los cierres de caja');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const abrirPdf = async (cierre) => {
    setAbriendoPdf(cierre?.id ?? null);
    try {
      const { blob } = await fetchPdfBlob(carteraAPI.corteCajaPdf(
        cierre?.fechaCierre,
        cierre?.efectivoContado ?? '0.00',
        cierre?.observaciones || '',
      ));
      if (!viewPdf(blob)) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cierre-caja-${cierre?.fechaCierre || 'sin-fecha'}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      alert(e?.message || 'No se pudo abrir el PDF del cierre');
    } finally {
      setAbriendoPdf(null);
    }
  };

  if (loading) {
    return     <div className="bg-slate-950 min-h-screen pt-3 px-5 pb-6 text-slate-100">Cargando cierres de caja...</div>;
  }
  if (error) {
    return <div className="p-6 bg-slate-950 min-h-screen pt-3 pb-6 text-rose-300">{error}</div>;
  }

  return (
    <div className="p-6 bg-slate-950 min-h-screen pt-3 pb-6 text-slate-100">
      <h1 className="text-xl font-bold mb-4">Cierres de Caja Guardados</h1>
      {cierres.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
          No hay cierres guardados.
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-800">
              <tr>
                <th className="px-3 py-2 text-left">Fecha</th>
                <th className="px-3 py-2 text-left">Usuario</th>
                <th className="px-3 py-2 text-right">Efectivo Esperado</th>
                <th className="px-3 py-2 text-right">Efectivo Contado</th>
                <th className="px-3 py-2 text-right">Diferencia</th>
                <th className="px-3 py-2 text-left">Observación</th>
                <th className="px-3 py-2 text-center">PDF</th>
              </tr>
            </thead>
            <tbody>
              {cierres.map((c, idx) => (
                <tr key={c?.id ?? idx} className="border-t border-slate-800">
                  <td className="px-3 py-2">{fechaLabel(c?.fechaCierre)}</td>
                  <td className="px-3 py-2">{c?.usuarioCierre || '-'}</td>
                  <td className="px-3 py-2 text-right">{fmt(c?.efectivoSistema)}</td>
                  <td className="px-3 py-2 text-right">{fmt(c?.efectivoContado)}</td>
                  <td className="px-3 py-2 text-right">{fmt(c?.diferencia)}</td>
                  <td className="px-3 py-2">{c?.observaciones || '-'}</td>
                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => abrirPdf(c)}
                      disabled={abriendoPdf === (c?.id ?? null)}
                      className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs disabled:opacity-50"
                    >
                      PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}