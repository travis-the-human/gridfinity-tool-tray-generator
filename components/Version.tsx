import packageJson from "../package.json"; // Adjust path as needed
import { withBasePath } from "@/lib/utils/BasePath";

const Version = () => {
  return (
    <a className="version" href={withBasePath("/changelog")}>
      Version {packageJson.version} - Beta {packageJson.releaseDate}
    </a>
  );
};

export default Version;
