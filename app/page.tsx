import Button from "@/components/Button";
import { getDictionary } from "./dictionaries";
import { withBasePath } from "@/lib/utils/BasePath";

export default async function Home() {
  const dictionary = await getDictionary("en");
  const step = (id: string, title: string, href: string, label: string, text: string) => (
    <div className="flex flex-col items-center gap-3 w-full max-w-sm">
      <h2 className="text-xl font-semibold text-center">{title}</h2>
      <a id={id} href={withBasePath(href)} className="w-full">
        <Button className="">
          <label>{label}</label>
        </Button>
      </a>
      <p className="text-sm opacity-80 text-center">{text}</p>
    </div>
  );
  return (
    <>
      <h1 className="text-center p-2 mt-14 xl:mt-8">{dictionary.description}</h1>
      <div className="mt-10 flex flex-col md:flex-row items-center md:items-start justify-center gap-10 px-4">
        {step(
          "home-step-tools",
          "Step 1: Trace Your Tools",
          "/contours",
          "Tools",
          "Add a tool from a photo of its traced outline, or from its measured size."
        )}
        {step(
          "home-step-projects",
          "Step 2: Layout Your Drawer(s)",
          "/projects",
          "Projects",
          "Arrange your tools in Gridfinity organizers for each drawer, then export for printing."
        )}
      </div>
      <p className="mt-10 text-center">
        <a href={withBasePath("/instructions")}>{dictionary.learnMore}</a>
      </p>
    </>
  );
}
