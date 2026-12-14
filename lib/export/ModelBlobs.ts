import { downloadFile } from "../utils/Download";
import JsZip from "jszip";

// `partNames` names the files inside the zip; ignored unless there is one
// name per blob.
const downloadModelBlobs = (
  blobs: Blob[],
  name: string,
  extension: string,
  partNames?: string[]
) => {
  if (blobs.length == 1) {
    downloadFile(blobs[0], `${name}.${extension}`);
  } else {
    const names =
      partNames && partNames.length == blobs.length
        ? partNames.map((it) => `${name}-${safeName(it)}`)
        : blobs.map((_, index) => `${name}-${index}`);
    asZipFile(blobs, names, extension).then((zip) =>
      downloadFile(zip, `${name}_${extension}.zip`)
    );
  }
};

const safeName = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9._-]+/g, "_");

const asZipFile = (
  blobs: Blob[],
  names: string[],
  extension: string
): Promise<Blob> => {
  var zip = new JsZip();
  blobs.forEach((blob, index) =>
    zip.file(`${names[index]}.${extension}`, blob)
  );
  return zip.generateAsync({ type: "blob" });
};

export default downloadModelBlobs;
