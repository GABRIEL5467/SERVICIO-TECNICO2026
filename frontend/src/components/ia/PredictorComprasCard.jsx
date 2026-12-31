import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function PredictorComprasCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/ia/predictor-compras');
        setData(res.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);
  return (
    <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
      <h2 className="text-lg font-bold mb-2">📦 Predictor de Compras IA</h2>
      {loading ? <p>Cargando...</p> : (
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{data?.resumenEjecutivoCompras}</p>
          <p className="text-sm font-bold">Inversión sugerida: ${data?.inversionTotalSugeridaUsd}</p>
        </div>
      )}
    </div>
  );
}
