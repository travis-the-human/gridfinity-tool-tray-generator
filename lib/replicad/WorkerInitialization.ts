import opencascade from "replicad-opencascadejs";
import { loadFont, setOC } from "replicad";
import { withBasePath } from "@/lib/utils/BasePath";

let initialized = false;

const initializedPromise = new Promise<void>(async (resolve) => {
  if (initialized) {
    resolve();
  } else {
    const OC = await opencascade({
      locateFile: () => withBasePath("/replicad_single.wasm"),
    });

    setOC(OC);
    await loadFont(withBasePath("/fonts/Roboto-Regular.ttf"));
    await loadFont(withBasePath("/fonts/Roboto-Bold.ttf"), "bold");
    initialized = true;
    resolve();
  }
});

export const waitForInitialization = async () => {
  await initializedPromise;
};