export async function fetchPdfBlob(endpoint) {
  const token = localStorage.getItem('token');
  const res = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!res.ok) {
    let msg = `No se pudo abrir el PDF (HTTP ${res.status})`;
    try {
      const texto = await res.text();
      if (texto) {
        try { msg = JSON.parse(texto)?.message || texto; } catch { msg = texto.slice(0, 200); }
      }
    } catch { /* ignore */ }
    if (res.status === 401 || res.status === 403) msg = 'Sesión expirada o sin permiso. Inicia sesión nuevamente.';
    throw new Error(msg);
  }
  const blob = await res.blob();
  if (!(blob.type || '').includes('pdf')) {
    const texto = await blob.text().catch(() => '');
    throw new Error(`La respuesta no es un PDF válido (${blob.type || 'sin tipo'}). ${texto.slice(0, 200)}`);
  }

  // Leer el nombre de archivo sugerido por el servidor (Content-Disposition).
  let filename = 'proforma.pdf';
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename\*?=(?:UTF-8'')?["']?([^;"']+)["']?/);
  if (match) {
    try { filename = decodeURIComponent(match[1]); } catch { filename = match[1]; }
  }

  return { blob, filename };
}
