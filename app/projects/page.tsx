import ContoursList from "@/components/contours/ContoursList";
import { getDictionary } from "../dictionaries";
import ModelsList from "@/components/models/ModelsList";

const ProjectsListPage = async () => {
  const dictionary = await getDictionary("en");

  return (
    <>
      <h1 className="page-title">{dictionary.models.title}</h1>
      <ModelsList dictionary={dictionary}></ModelsList>{" "}
    </>
  );
};

export default ProjectsListPage;
