import { getDictionary } from "../dictionaries";
import DetailsForm from "@/components/details/DetailsForm";

export default async function Details() {
  const dictionary = await getDictionary("en");

  return (
    <>
      <h1 className="page-title">{dictionary.details.title}</h1>
      <DetailsForm dictionary={dictionary}></DetailsForm>
    </>
  );
}
