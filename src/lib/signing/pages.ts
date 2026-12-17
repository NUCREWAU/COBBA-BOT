import "server-only";

export async function renderPdfPage(bytes: Uint8Array, index: number) {
  const mupdf = (await import("mupdf")) as unknown as {
    Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): { toPixmap(matrix: unknown, colorspace: unknown, alpha: boolean): { asPNG(): Uint8Array } } } };
    Matrix: { scale(x: number, y: number): unknown };
    ColorSpace: { DeviceRGB: unknown };
  };
  const doc = mupdf.Document.openDocument(bytes, "application/pdf");
  if (index < 0 || index >= doc.countPages()) return null;
  const page = doc.loadPage(index);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(1.6, 1.6), mupdf.ColorSpace.DeviceRGB, false);
  return pixmap.asPNG();
}
