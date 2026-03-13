import qr from "qr-image";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

export const runtime = "nodejs";

const MARGIN = 2;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const text = searchParams.get("text") || "hello";
  const format = searchParams.get("format") || "png";

  // PNG
  if (format === "png") {
    const buffer = qr.imageSync(text, {
      type: "png",
      size: 32,
      margin: MARGIN,
    });
    const data = typeof buffer === "string" ? Buffer.from(buffer) : buffer;

    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/png",
      },
    });
  }

  // JPEG
  if (format === "jpeg") {
    const pngBuffer = qr.imageSync(text, {
      type: "png",
      size: 32,
      margin: MARGIN,
    });
    const jpegBuffer = await sharp(pngBuffer).jpeg().toBuffer();

    return new Response(new Uint8Array(jpegBuffer), {
      headers: {
        "Content-Type": "image/jpeg",
      },
    });
  }

  // SVG
  if (format === "svg") {
    const buffer = qr.imageSync(text, { type: "svg", margin: MARGIN });

    return new Response(
      typeof buffer === "string" ? Buffer.from(buffer) : new Uint8Array(buffer),
      {
        headers: {
          "Content-Type": "image/svg+xml",
        },
      },
    );
  }

  // EPS
  if (format === "eps") {
    const buffer = qr.imageSync(text, { type: "eps", margin: MARGIN });

    return new Response(
      typeof buffer === "string" ? Buffer.from(buffer) : new Uint8Array(buffer),
      {
        headers: {
          "Content-Type": "application/postscript",
        },
      },
    );
  }

  // PDF
  if (format === "pdf") {
    const pngBuffer = qr.imageSync(text, {
      type: "png",
      size: 32,
      margin: MARGIN,
    });

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([800, 800]);

    const pngImage = await pdfDoc.embedPng(pngBuffer);

    page.drawImage(pngImage, {
      x: 0,
      y: 0,
      width: 800,
      height: 800,
    });

    const pdfBytes = await pdfDoc.save();

    return new Response(new Uint8Array(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  }

  return new Response("Unsupported format", { status: 400 });
}
