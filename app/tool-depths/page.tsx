import { getDictionary } from "../dictionaries";
import ToolDepthsPage from "@/components/depths/ToolDepthsPage";

export default async function ToolDepthsRoute() {
  const dictionary = await getDictionary("en");
  return <ToolDepthsPage dictionary={dictionary}></ToolDepthsPage>;
}
