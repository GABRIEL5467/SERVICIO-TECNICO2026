package com.taller.serviciotecnico.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class CalculadoraErpUtil {

	private static final int SCALE_INTERMEDIO = 6;
	private static final int SCALE_PERSISTENCIA = 4;
	private static final int SCALE_VISUALIZACION = 2;
	private static final BigDecimal MARGEN_MAXIMO_SEGURO = new BigDecimal("95.0000");
	private static final BigDecimal MARGEN_POR_DEFECTO = new BigDecimal("25.0000");
	private static final BigDecimal IVA_ECUADOR = new BigDecimal("1.15");
	private static final BigDecimal CIEN = new BigDecimal("100");

	private CalculadoraErpUtil() {
	}

	public static BigDecimal scale4(BigDecimal valor) {
		if (valor == null) return BigDecimal.ZERO;
		return valor.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal scale2(BigDecimal valor) {
		if (valor == null) return BigDecimal.ZERO;
		return valor.setScale(SCALE_VISUALIZACION, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularNuevoCostoPromedio(int stockActual, BigDecimal costoPromedioActual, int cantidadIngreso, BigDecimal costoCompraNuevo) {
		if (costoPromedioActual == null) costoPromedioActual = BigDecimal.ZERO;
		if (costoCompraNuevo == null) costoCompraNuevo = BigDecimal.ZERO;

		BigDecimal valorStockActual = BigDecimal.valueOf(stockActual).multiply(costoPromedioActual).setScale(SCALE_INTERMEDIO, RoundingMode.HALF_UP);
		BigDecimal valorIngresoNuevo = BigDecimal.valueOf(cantidadIngreso).multiply(costoCompraNuevo).setScale(SCALE_INTERMEDIO, RoundingMode.HALF_UP);
		int totalStock = stockActual + cantidadIngreso;

		if (totalStock <= 0) {
			return BigDecimal.ZERO.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
		}

		return valorStockActual.add(valorIngresoNuevo)
				.divide(BigDecimal.valueOf(totalStock), SCALE_INTERMEDIO, RoundingMode.HALF_UP)
				.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularPrecioVentaDesdeMargenReal(BigDecimal costoPromedio, BigDecimal margenRealPorcentaje) {
		if (costoPromedio == null) costoPromedio = BigDecimal.ZERO;
		if (margenRealPorcentaje == null) margenRealPorcentaje = MARGEN_POR_DEFECTO;

		if (margenRealPorcentaje.compareTo(MARGEN_MAXIMO_SEGURO) > 0) {
			margenRealPorcentaje = MARGEN_MAXIMO_SEGURO;
		}
		if (margenRealPorcentaje.compareTo(BigDecimal.ZERO) < 0) {
			margenRealPorcentaje = BigDecimal.ZERO;
		}

		BigDecimal divisor = CIEN.subtract(margenRealPorcentaje);
		if (divisor.compareTo(BigDecimal.ZERO) <= 0) {
			divisor = new BigDecimal("0.0001");
		}

		return costoPromedio.divide(divisor, SCALE_INTERMEDIO, RoundingMode.HALF_UP)
				.multiply(CIEN)
				.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularMargenRealPorcentaje(BigDecimal costoPromedio, BigDecimal precioVentaSinIva) {
		if (costoPromedio == null) costoPromedio = BigDecimal.ZERO;
		if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;

		if (precioVentaSinIva.compareTo(BigDecimal.ZERO) <= 0) {
			return BigDecimal.ZERO.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
		}

		BigDecimal utilidad = precioVentaSinIva.subtract(costoPromedio);
		return utilidad.divide(precioVentaSinIva, SCALE_INTERMEDIO, RoundingMode.HALF_UP)
				.multiply(CIEN)
				.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularRecargoSobreCostoPorcentaje(BigDecimal costoPromedio, BigDecimal precioVentaSinIva) {
		if (costoPromedio == null) costoPromedio = BigDecimal.ZERO;
		if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;

		if (costoPromedio.compareTo(BigDecimal.ZERO) <= 0) {
			return BigDecimal.ZERO.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
		}

		BigDecimal utilidad = precioVentaSinIva.subtract(costoPromedio);
		return utilidad.divide(costoPromedio, SCALE_INTERMEDIO, RoundingMode.HALF_UP)
				.multiply(CIEN)
				.setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularPrecioConIva15(BigDecimal precioVentaSinIva) {
		if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;
		return precioVentaSinIva.multiply(IVA_ECUADOR).setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}

	public static BigDecimal calcularUtilidadNeta(BigDecimal precioVentaSinIva, BigDecimal costoPromedio) {
		if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;
		if (costoPromedio == null) costoPromedio = BigDecimal.ZERO;
		return precioVentaSinIva.subtract(costoPromedio).setScale(SCALE_PERSISTENCIA, RoundingMode.HALF_UP);
	}
}
