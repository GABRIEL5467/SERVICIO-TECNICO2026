import React, { useState } from 'react';
import CopilotoGarantiaModal from '../components/ia/CopilotoGarantiaModal';

export default function GarantiasPage() {
  const [open, setOpen] = useState(true);
  return (
    <div className="p-6 bg-slate-900 text-slate-100 min-h-screen pt-3 pb-6">
      <h1 className="text-xl font-bold mb-4">Garantías / Consulta IMEI</h1>
      <CopilotoGarantiaModal isOpen={open} onClose={() => setOpen(false)} />
      {!open && <button onClick={() => setOpen(true)} className="px-4 py-2 bg-blue-600 rounded text-white">Abrir Copiloto</button>}
    </div>
  );
}
