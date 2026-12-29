const IVA_ECUADOR = 1.15;
const MARGEN_DEFECTO = 25;
const MARGEN_MAXIMO = 95;

export const formatear2 = (valor) => {
  const n = parseNumero(valor);
  if (Number.isNaN(n)) return '0.00';
  return n.toFixed(2);
};

export const formatear4 = (valor) => {
  const n = parseNumero(valor);
  if (Number.isNaN(n)) return '0.0000';
  return n.toFixed(4);
};

export const parseNumero = (valor) => {
  if (valor === null || valor === undefined || valor === '') return 0;
  if (typeof valor === 'number') return valor;
  const s = String(valor).replace(/[$,]/g, '').trim();
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
};

export const recalcularDesdeCostoOMargen = (costoPromedio, margenRealPct = MARGEN_DEFECTO) => {
  const costo = parseNumero(costoPromedio);
  const margen = Math.max(0, Math.min(MARGEN_MAXIMO, parseNumero(margenRealPct)));

  let precioSinIva = 0;
  if (margen >= MARGEN_MAXIMO) {
    precioSinIva = costo / 0.05;
  } else if (margen >= 100) {
    precioSinIva = costo / 0.0001;
  } else {
    precioSinIva = costo / (1 - margen / 100);
  }

  const precioConIva = precioSinIva * IVA_ECUADOR;
  const utilidadUsd = precioSinIva - costo;
  const recargoCostoPct = costo > 0 ? ((precioSinIva - costo) / costo) * 100 : 0;

  return {
    precioSinIva: Number(precioSinIva.toFixed(4)),
    precioConIva: Number(precioConIva.toFixed(4)),
    utilidadUsd: Number(utilidadUsd.toFixed(4)),
    margenRealPct: Number(margen.toFixed(4)),
    recargoCostoPct: Number(recargoCostoPct.toFixed(4)),
  };
};

export const recalcularDesdePrecioSinIva = (costoPromedio, precioSinIva) => {
  const costo = parseNumero(costoPromedio);
  const pSinIva = parseNumero(precioSinIva);

  let margenRealPct = 0;
  if (pSinIva > 0) {
    margenRealPct = ((pSinIva - costo) / pSinIva) * 100;
  }
  if (margenRealPct > MARGEN_MAXIMO) margenRealPct = MARGEN_MAXIMO;
  if (margenRealPct < 0) margenRealPct = 0;

  const precioConIva = pSinIva * IVA_ECUADOR;
  const utilidadUsd = pSinIva - costo;
  const recargoCostoPct = costo > 0 ? ((pSinIva - costo) / costo) * 100 : 0;

  return {
    precioSinIva: Number(pSinIva.toFixed(4)),
    precioConIva: Number(precioConIva.toFixed(4)),
    utilidadUsd: Number(utilidadUsd.toFixed(4)),
    margenRealPct: Number(margenRealPct.toFixed(4)),
    recargoCostoPct: Number(recargoCostoPct.toFixed(4)),
  };
};

export const recalcularDesdePrecioConIva = (costoPromedio, precioConIva) => {
  const costo = parseNumero(costoPromedio);
  const pConIva = parseNumero(precioConIva);

  const precioSinIva = pConIva / IVA_ECUADOR;

  let margenRealPct = 0;
  if (precioSinIva > 0) {
    margenRealPct = ((precioSinIva - costo) / precioSinIva) * 100;
  }
  if (margenRealPct > MARGEN_MAXIMO) margenRealPct = MARGEN_MAXIMO;
  if (margenRealPct < 0) margenRealPct = 0;

  const utilidadUsd = precioSinIva - costo;
  const recargoCostoPct = costo > 0 ? ((precioSinIva - costo) / costo) * 100 : 0;

  return {
    precioSinIva: Number(precioSinIva.toFixed(4)),
    precioConIva: Number(pConIva.toFixed(4)),
    utilidadUsd: Number(utilidadUsd.toFixed(4)),
    margenRealPct: Number(margenRealPct.toFixed(4)),
    recargoCostoPct: Number(recargoCostoPct.toFixed(4)),
  };
};

export const obtenerColorMargen = (margenRealPct) => {
  const m = parseNumero(margenRealPct);
  if (m >= 25) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  if (m >= 15) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
};

export const obtenerEtiquetaMargen = (margenRealPct) => {
  const m = parseNumero(margenRealPct);
  if (m >= 25) return 'Margen saludable';
  if (m >= 15) return 'Margen bajo';
  return 'Margen crítico';
};

/* ========================================================================
   FUNCIONES DE REDONDEO CONSISTENTE A 2 DECIMALES (centavos)
   Garantizan que el total mostrado en React coincida al centavo
   con el total calculado por Java en el PDF RIDE.
   ======================================================================== */

/**
 * Redondea cualquier valor numérico a exactamente 2 decimales.
 * Usa Number((valor).toFixed(2)) para evitar errores de punto flotante.
 */
export const redondear2 = (valor) => {
  const n = parseNumero(valor);
  return Number(n.toFixed(2));
};

/**
 * Calcula el IVA al 15% de Ecuador, redondeado a 2 decimales.
 * IVA = subtotal * 0.15
 */
export const calcularIva15 = (subtotal) => {
  const s = parseNumero(subtotal);
  return redondear2(s * 0.15);
};

/**
 * Calcula el total con IVA 15%, redondeado a 2 decimales.
 * Total = subtotal + IVA
 */
export const calcularTotalConIva15 = (subtotal) => {
  const s = parseNumero(subtotal);
  const iva = calcularIva15(s);
  return redondear2(s + iva);
};

/**
 * Calcula el Margen Real %: ((precioSinIva - costo) / precioSinIva) * 100
 * Redondeado a 2 decimales. Retorna 0 si precioSinIva es 0.
 */
export const calcularMargenRealPct = (precioSinIva, costo) => {
  const p = parseNumero(precioSinIva);
  const c = parseNumero(costo);
  if (p <= 0) return 0;
  return redondear2(((p - c) / p) * 100);
};

/**
 * Calcula los totales de un carrito de compras con redondeo consistente a 2 decimales.
 * items: array de objetos con { precioUnitarioSinIva, cantidad }
 * Retorna { subtotal, iva, total } todos redondeados a 2 decimales.
 */
export const calcularTotalesCarrito = (items) => {
  const lista = items || [];
  let subtotalBruto = 0;
  lista.forEach((it) => {
    const p = parseNumero(it.precioUnitarioSinIva);
    const c = parseNumero(it.cantidad);
    subtotalBruto += p * c;
  });
  const subtotal = redondear2(subtotalBruto);
  const iva = calcularIva15(subtotal);
  const total = redondear2(subtotal + iva);
  return { subtotal, iva, total };
};

