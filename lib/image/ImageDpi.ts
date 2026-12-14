// Reads the scan resolution stored in an image file, so a scanned page can
// be measured without any reference marks. Supports PNG (pHYs) and JPEG
// (EXIF XResolution, then JFIF density). Returns undefined when the file
// does not say, or only states an aspect ratio.

const MAX_HEADER_BYTES = 256 * 1024;

const readPngDpi = (view: DataView): number | undefined => {
  let offset = 8;
  while (offset + 8 <= view.byteLength) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(
      view.getUint8(offset + 4),
      view.getUint8(offset + 5),
      view.getUint8(offset + 6),
      view.getUint8(offset + 7)
    );
    if (type == "pHYs" && offset + 17 <= view.byteLength) {
      const perUnitX = view.getUint32(offset + 8);
      const unit = view.getUint8(offset + 16);
      return unit == 1 && perUnitX > 0 ? perUnitX * 0.0254 : undefined;
    }
    if (type == "IDAT" || type == "IEND") return undefined;
    offset += 12 + length;
  }
  return undefined;
};

const readExifDpi = (view: DataView, start: number, end: number): number | undefined => {
  // "Exif\0\0" then a TIFF header.
  if (view.getUint32(start) != 0x45786966) return undefined;
  const tiff = start + 6;
  if (tiff + 8 > end) return undefined;
  const little = view.getUint16(tiff) == 0x4949;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return undefined;
  let resolution: number | undefined;
  let unit = 2;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) break;
    const tag = u16(entry);
    if (tag == 0x011a) {
      const at = tiff + u32(entry + 8);
      if (at + 8 <= end) {
        const denominator = u32(at + 4);
        if (denominator > 0) resolution = u32(at) / denominator;
      }
    } else if (tag == 0x0128) {
      unit = u16(entry + 8);
    }
  }
  if (!resolution || resolution <= 1) return undefined;
  if (unit == 3) return resolution * 2.54;
  if (unit == 2) return resolution;
  return undefined;
};

const readJpegDpi = (view: DataView): number | undefined => {
  let offset = 2;
  let jfif: number | undefined;
  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) != 0xff) return jfif;
    const marker = view.getUint8(offset + 1);
    if (marker == 0xda || marker == 0xd9) break;
    const length = view.getUint16(offset + 2);
    const start = offset + 4;
    const end = Math.min(view.byteLength, offset + 2 + length);
    if (marker == 0xe1 && end - start > 14) {
      const exif = readExifDpi(view, start, end);
      if (exif) return exif;
    }
    if (marker == 0xe0 && end - start >= 14 && view.getUint32(start) == 0x4a464946) {
      const units = view.getUint8(start + 7);
      const density = view.getUint16(start + 8);
      if (density > 1 && units == 1) jfif = density;
      if (density > 1 && units == 2) jfif = density * 2.54;
    }
    offset += 2 + length;
  }
  return jfif;
};

export const dpiOfBytes = (buffer: ArrayBuffer): number | undefined => {
  const view = new DataView(buffer);
  if (view.byteLength < 12) return undefined;
  try {
    if (view.getUint32(0) == 0x89504e47) return round(readPngDpi(view));
    if (view.getUint16(0) == 0xffd8) return round(readJpegDpi(view));
  } catch {
    return undefined;
  }
  return undefined;
};

const round = (dpi?: number) =>
  dpi == undefined ? undefined : Math.round(dpi * 100) / 100;

export const dpiOfBlob = async (blob: Blob): Promise<number | undefined> =>
  dpiOfBytes(await blob.slice(0, MAX_HEADER_BYTES).arrayBuffer());
