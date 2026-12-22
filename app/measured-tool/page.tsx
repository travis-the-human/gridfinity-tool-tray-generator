import { getDictionary } from "../dictionaries";
import MeasuredToolPage from "@/components/measured/MeasuredToolPage";

export default async function MeasuredToolRoute() {
  const dictionary = await getDictionary("en");
  return <MeasuredToolPage dictionary={dictionary}></MeasuredToolPage>;
}
