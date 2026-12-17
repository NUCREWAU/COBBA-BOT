import { PDFDocument, rgb } from "pdf-lib";
import sharp from "sharp";

export class CleanError extends Error {}

export type PageEdit = {
  rotation: number;
  crop: { x: number; y: number; w: number; h: number };
};

const MAX_EDGE = 2200;
const MAX_PAGES = 8;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function clampEdit(value: PageEdit): PageEdit {
  const rotation = clamp(Number(value.rotation) || 0, -30, 390);
  const crop = value.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const x = clamp(Number(crop.x) || 0, 0, 0.95);
  const y = clamp(Number(crop.y) || 0, 0, 0.95);
  const w = clamp(Number(crop.w) || 1, 0.05, 1 - x);
  const h = clamp(Number(crop.h) || 1, 0.05, 1 - y);
  return { rotation, crop: { x, y, w, h } };
}

async function jpegPage(bytes: Uint8Array | Buffer) {
  return sharp(bytes)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 86 })
    .toBuffer();
}

async function rasterPdf(bytes: Uint8Array) {
  const mupdf = await import("mupdf");
  let doc: import("mupdf").Document;
  try {
    doc = mupdf.Document.openDocument(bytes, "application/pdf");
  } catch {
    throw new CleanError("That PDF could not be read.");
  }
  const count = doc.countPages();
  if (count < 1) throw new CleanError("That PDF has no pages.");
  if (count > MAX_PAGES) throw new CleanError("Send up to 8 pages.");
  const pages: Uint8Array[] = [];
  for (let index = 0; index < count; index += 1) {
    const page = doc.loadPage(index);
    const bounds = page.getBounds();
    const longest = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1], 1);
    const scale = Math.min(2, MAX_EDGE / longest);
    pages.push(page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false).asPNG());
  }
  return pages;
}

export async function pagesFromUploads(files: { bytes: Uint8Array; mime: string }[]) {
  if (files.length < 1 || files.length > 4) throw new CleanError("Send one to four files.");
  const pages: Buffer[] = [];
  for (const file of files) {
    const pdf = file.mime === "application/pdf" || (file.bytes[0] === 0x25 && file.bytes[1] === 0x50);
    const rasters = pdf ? await rasterPdf(file.bytes) : [file.bytes];
    for (const raster of rasters) {
      let sides: Buffer[];
      try {
        sides = await splitSides(await jpegPage(raster));
      } catch {
        throw new CleanError("Use a JPEG, PNG, WEBP or PDF.");
      }
      for (const side of sides) {
        pages.push(side);
        if (pages.length > MAX_PAGES) throw new CleanError("Send up to 8 pages.");
      }
    }
  }
  if (pages.length < 1) throw new CleanError("That file could not be read.");
  return pages;
}

function rotateRaw(data: Buffer, width: number, height: number, degrees: number) {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const nextWidth = Math.max(1, Math.ceil(Math.abs(width * cos) + Math.abs(height * sin)));
  const nextHeight = Math.max(1, Math.ceil(Math.abs(width * sin) + Math.abs(height * cos)));
  const out = Buffer.alloc(nextWidth * nextHeight, 255);
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const ncx = (nextWidth - 1) / 2;
  const ncy = (nextHeight - 1) / 2;
  for (let y = 0; y < nextHeight; y += 1) {
    for (let x = 0; x < nextWidth; x += 1) {
      const dx = x - ncx;
      const dy = y - ncy;
      const sx = Math.round(cos * dx + sin * dy + cx);
      const sy = Math.round(-sin * dx + cos * dy + cy);
      if (sx >= 0 && sy >= 0 && sx < width && sy < height) out[y * nextWidth + x] = data[sy * width + sx];
    }
  }
  return { data: out, width: nextWidth, height: nextHeight };
}

function uprightScore(data: Buffer, width: number, height: number) {
  let total = 0;
  const rows = new Float64Array(height);
  for (let y = 0; y < height; y += 1) {
    let ink = 0;
    const start = y * width;
    for (let x = 0; x < width; x += 1) {
      if (data[start + x] < 210) ink += 1;
    }
    rows[y] = ink;
    total += ink;
  }
  const mean = total / height;
  let variance = 0;
  for (let y = 0; y < height; y += 1) variance += (rows[y] - mean) ** 2;
  return variance / height;
}

async function deskewAngle(source: Buffer) {
  const small = await sharp(source).resize({ width: 480, withoutEnlargement: true }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const base = { data: small.data, width: small.info.width, height: small.info.height };
  const scoreAt = (angle: number) => {
    if (angle === 0) return uprightScore(base.data, base.width, base.height);
    const turned = rotateRaw(base.data, base.width, base.height, angle);
    return uprightScore(turned.data, turned.width, turned.height);
  };
  let best = 0;
  let bestScore = scoreAt(0);
  for (let angle = -8; angle <= 8; angle += 1) {
    const score = scoreAt(angle);
    if (score > bestScore) {
      best = angle;
      bestScore = score;
    }
  }
  if (best === 0) return 0;
  for (let angle = best - 1; angle <= best + 1; angle += 0.5) {
    const score = scoreAt(angle);
    if (score > bestScore) {
      best = angle;
      bestScore = score;
    }
  }
  const straight = scoreAt(0);
  if (bestScore < straight * 1.04) return 0;
  return Math.round(best * 2) / 2;
}

async function contentCrop(source: Buffer): Promise<PageEdit["crop"]> {
  const image = await sharp(source).greyscale().raw().toBuffer({ resolveWithObject: true });
  const width = image.info.width;
  const height = image.info.height;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let ink = 0;
  for (let y = 0; y < height; y += 1) {
    const start = y * width;
    for (let x = 0; x < width; x += 1) {
      if (image.data[start + x] < 232) {
        ink += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || ink < width * height * 0.01) return { x: 0, y: 0, w: 1, h: 1 };
  const padX = Math.round(width * 0.02);
  const padY = Math.round(height * 0.02);
  minX = Math.max(0, minX - padX);
  minY = Math.max(0, minY - padY);
  maxX = Math.min(width - 1, maxX + padX);
  maxY = Math.min(height - 1, maxY + padY);
  return {
    x: minX / width,
    y: minY / height,
    w: (maxX - minX + 1) / width,
    h: (maxY - minY + 1) / height,
  };
}

export async function autoEdit(source: Buffer): Promise<PageEdit> {
  const rotation = await deskewAngle(source);
  const turned = rotation === 0 ? source : await sharp(source).rotate(rotation, { background: "#ffffff" }).toBuffer();
  return clampEdit({ rotation, crop: await contentCrop(turned) });
}

async function applyEdit(source: Buffer, edit: PageEdit, quality: number, edge: number) {
  const page = clampEdit(edit);
  const turned = await sharp(source).rotate(page.rotation, { background: "#ffffff" }).toBuffer();
  const meta = await sharp(turned).metadata();
  const width = meta.width ?? 1;
  const height = meta.height ?? 1;
  const left = clamp(Math.round(page.crop.x * width), 0, width - 1);
  const top = clamp(Math.round(page.crop.y * height), 0, height - 1);
  const cropWidth = clamp(Math.round(page.crop.w * width), 1, width - left);
  const cropHeight = clamp(Math.round(page.crop.h * height), 1, height - top);
  return sharp(turned)
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality })
    .toBuffer();
}

function quietCut(ink: number[], span: number) {
  const count = ink.length;
  if (count < 40) return -1;
  const start = Math.floor(count * 0.28);
  const end = Math.ceil(count * 0.72);
  let bestStart = -1;
  let bestLength = 0;
  let run = 0;
  let runStart = start;
  for (let index = start; index < end; index += 1) {
    if (ink[index] / span < 0.025) {
      if (run === 0) runStart = index;
      run += 1;
      if (run > bestLength) {
        bestLength = run;
        bestStart = runStart;
      }
    } else {
      run = 0;
    }
  }
  if (bestLength < count * 0.06) return -1;
  const cut = bestStart + Math.floor(bestLength / 2);
  const left = ink.slice(0, cut).reduce((sum, value) => sum + value, 0);
  const right = ink.slice(cut).reduce((sum, value) => sum + value, 0);
  const total = left + right;
  if (total < span * count * 0.02 || left / total < 0.15 || right / total < 0.15) return -1;
  return cut;
}

export async function splitSides(source: Buffer) {
  const oriented = await sharp(source).rotate().toBuffer();
  const meta = await sharp(oriented).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width < 80 || height < 80) return [oriented];
  const sample = await sharp(oriented)
    .resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sampleWidth = sample.info.width;
  const sampleHeight = sample.info.height;
  const columns = new Array<number>(sampleWidth).fill(0);
  const rows = new Array<number>(sampleHeight).fill(0);
  for (let y = 0; y < sampleHeight; y += 1) {
    for (let x = 0; x < sampleWidth; x += 1) {
      if (sample.data[y * sampleWidth + x] < 210) {
        columns[x] += 1;
        rows[y] += 1;
      }
    }
  }
  const vertical = quietCut(columns, sampleHeight);
  const horizontal = quietCut(rows, sampleWidth);
  if (vertical < 0 && horizontal < 0) return [oriented];
  const useVertical = horizontal < 0 || (vertical >= 0 && vertical / sampleWidth <= horizontal / sampleHeight);
  if (useVertical && vertical >= 0) {
    const cut = Math.max(1, Math.min(width - 1, Math.round((vertical / sampleWidth) * width)));
    const left = await sharp(oriented).extract({ left: 0, top: 0, width: cut, height }).jpeg({ quality: 86 }).toBuffer();
    const right = await sharp(oriented).extract({ left: cut, top: 0, width: width - cut, height }).jpeg({ quality: 86 }).toBuffer();
    return [left, right];
  }
  const cut = Math.max(1, Math.min(height - 1, Math.round((horizontal / sampleHeight) * height)));
  const top = await sharp(oriented).extract({ left: 0, top: 0, width, height: cut }).jpeg({ quality: 86 }).toBuffer();
  const bottom = await sharp(oriented).extract({ left: 0, top: cut, width, height: height - cut }).jpeg({ quality: 86 }).toBuffer();
  return [top, bottom];
}

async function oneSheet(images: Buffer[]) {
  const fitted: Buffer[] = [];
  for (const image of images) {
    fitted.push(await sharp(image).resize({ width: 1400, height: 900, fit: "inside" }).jpeg({ quality: 82 }).toBuffer());
  }
  const metas = await Promise.all(fitted.map((image) => sharp(image).metadata()));
  const width = Math.max(...metas.map((meta) => meta.width ?? 1), 1);
  const gap = images.length > 1 ? 28 : 0;
  const pad = 24;
  let top = pad;
  const layers: { input: Buffer; left: number; top: number }[] = [];
  for (let index = 0; index < fitted.length; index += 1) {
    const imageWidth = metas[index].width ?? 1;
    const imageHeight = metas[index].height ?? 1;
    layers.push({ input: fitted[index], left: Math.round((width - imageWidth) / 2), top });
    top += imageHeight + gap;
  }
  return sharp({ create: { width, height: top - gap + pad, channels: 3, background: "#ffffff" } })
    .composite(layers)
    .jpeg({ quality: 82 })
    .toBuffer();
}

async function buildPdf(pages: Buffer[]) {
  const preview = await oneSheet(pages);
  const doc = await PDFDocument.create();
  const image = await doc.embedJpg(preview);
  const landscape = pages.length === 1 && image.width > image.height;
  const pageWidth = landscape ? 841.89 : 595.28;
  const pageHeight = landscape ? 595.28 : 841.89;
  const scale = Math.min((pageWidth - 56) / image.width, (pageHeight - 56) / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const page = doc.addPage([pageWidth, pageHeight]);
  page.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: rgb(1, 1, 1) });
  page.drawImage(image, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
  return { pdf: Buffer.from(await doc.save()), preview };
}

export async function renderPdf(sources: Buffer[], edits: PageEdit[]) {
  if (sources.length !== edits.length || sources.length < 1) throw new CleanError("That page could not be saved.");
  let quality = 82;
  let edge = MAX_EDGE;
  let pages = await Promise.all(sources.map((source, index) => applyEdit(source, edits[index], quality, edge)));
  let built = await buildPdf(pages);
  if (built.pdf.length > 10 * 1024 * 1024) {
    quality = 62;
    edge = 1600;
    pages = await Promise.all(sources.map((source, index) => applyEdit(source, edits[index], quality, edge)));
    built = await buildPdf(pages);
  }
  if (built.pdf.length > 10 * 1024 * 1024) throw new CleanError("That PDF is too large to store.");
  return built;
}
