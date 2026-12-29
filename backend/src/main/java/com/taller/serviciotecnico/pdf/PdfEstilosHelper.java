package com.taller.serviciotecnico.pdf;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.pdf.PdfPCell;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Hashtable;
import javax.imageio.ImageIO;

public class PdfEstilosHelper {
	public static final Color DARK = new Color(15, 23, 42);
	public static final Color SLATE = new Color(71, 85, 105);
	public static final Color LIGHT = new Color(248, 250, 252);
	public static final Color BORDER = new Color(203, 213, 225);
	public static final Color PRIMARY = new Color(30, 58, 138);
	public static final Color ACCENT = new Color(56, 189, 248);
	public static final Color TEXT_MUTED = new Color(100, 116, 139);

	public static Font title() { return new Font(Font.HELVETICA, 14, Font.BOLD, Color.WHITE); }
	public static Font normal() { return new Font(Font.HELVETICA, 9, Font.NORMAL, Color.BLACK); }
	public static Font small() { return new Font(Font.HELVETICA, 7, Font.NORMAL, Color.BLACK); }
	public static Font bold() { return new Font(Font.HELVETICA, 9, Font.BOLD, Color.BLACK); }

	public static Image generarQR(String texto, int ancho, int alto) throws Exception {
		Hashtable<EncodeHintType, Object> hints = new Hashtable<>();
		hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
		hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
		QRCodeWriter writer = new QRCodeWriter();
		BitMatrix bitMatrix = writer.encode(texto, BarcodeFormat.QR_CODE, ancho, alto, hints);
		BufferedImage imagen = toBufferedImage(bitMatrix);
		ByteArrayOutputStream baos = new ByteArrayOutputStream();
		ImageIO.write(imagen, "PNG", baos);
		return Image.getInstance(baos.toByteArray());
	}

	public static Image generarLogo(byte[] datos, int ancho, int alto) throws Exception {
		if (datos == null || datos.length == 0) return null;
		Image logo = Image.getInstance(datos);
		logo.scaleToFit(ancho, alto);
		return logo;
	}

	private static BufferedImage toBufferedImage(BitMatrix matriz) {
		int w = matriz.getWidth();
		int h = matriz.getHeight();
		BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
		for (int x = 0; x < w; x++) {
			for (int y = 0; y < h; y++) {
				img.setRGB(x, y, matriz.get(x, y) ? 0xFF000000 : 0xFFFFFFFF);
			}
		}
		return img;
	}

	public static PdfPCell reglaDivisoria(Color color, float grosor) {
		PdfPCell celda = new PdfPCell();
		celda.setBorder(0);
		celda.setMinimumHeight(grosor);
		celda.setPadding(0);
		celda.setBackgroundColor(color);
		return celda;
	}
}