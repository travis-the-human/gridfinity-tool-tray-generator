import ContoursList from "@/components/contours/ContoursList";
import { getDictionary } from "../dictionaries";

const ContoursListPage = async () => {
  const dictionary = await getDictionary("en");

  return (
    <>
      <h1 className="page-title">{dictionary.contours.title}</h1>
      <ContoursList dictionary={dictionary}></ContoursList>{" "}
    </>
  );
};

export default ContoursListPage;
