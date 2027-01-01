import { getDictionary } from "../dictionaries";
import CalibrationSheetGenerator from "@/components/calibration-sheet/CalibrationSheetGenerator";

export default async function CalibrationSheet() {
  const dictionary = await getDictionary("en");

  return (
    <>
      <h1 className="page-title">{dictionary.calibrationSheet.title}</h1>
      <CalibrationSheetGenerator dictionary={dictionary}></CalibrationSheetGenerator>
    </>
  );
}
