import packageJson from "../package.json"; // Adjust path as needed
import { withBasePath } from "@/lib/utils/BasePath";

const Version = () => {
  return (
    <div className="ml-auto mr-4 my-auto">
      <a href={withBasePath("/changelog")}>
        <label className="text-base cursor-pointer">
          Version: {packageJson.version} · fork {packageJson.forkVersion}
        </label>
      </a>
    </div>
  );
};

export default Version;
