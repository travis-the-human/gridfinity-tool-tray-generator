import Button from "@/components/Button";
import { getDictionary } from "./dictionaries";
import { withBasePath } from "@/lib/utils/BasePath";

export default async function Home() {
  const dictionary = await getDictionary("en");
  const step = (id: string, title: string, href: string, label: string, text: string) => (
    <section className="step">
      <h2>{title}</h2>
      <a id={id} href={withBasePath(href)} className="w-full no-underline">
        <Button className="">
          <label>{label}</label>
        </Button>
      </a>
      <p className="muted">{text}</p>
    </section>
  );
  return (
    <div className="home">
      <h1 className="page-title mb-0">{dictionary.description}</h1>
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
      <p className="text-center">
        <a href={withBasePath("/instructions")}>{dictionary.learnMore}</a>
      </p>
    </div>
  );
}
