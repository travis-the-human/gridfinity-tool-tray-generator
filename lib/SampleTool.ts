import { withBasePath } from "@/lib/utils/BasePath";
import { scaleImage } from "@/lib/utils/ImageData";

export const SAMPLE_PHOTO = "/samples/sample-traced-pliers.jpg";
const SAMPLE_TOOL = "/samples/sample-tool.json";

type AddRecord = (value: any) => Promise<number>;

// Adds the bundled, already calibrated pliers to the Tools list, so the
// editor can be tried without photographing anything.
export const addSampleTool = async (addFile: AddRecord, addDetails: AddRecord) => {
  const [photo, tool] = await Promise.all([
    fetch(withBasePath(SAMPLE_PHOTO)).then((r) => r.blob()),
    fetch(withBasePath(SAMPLE_TOOL)).then((r) => r.json()),
  ]);
  const imageFile = await addFile({ blob: photo });
  const thumbnail = await addFile({ blob: await scaleImage(photo) });
  return addDetails({ ...tool, imageFile, thumbnail, addDate: new Date() });
};
