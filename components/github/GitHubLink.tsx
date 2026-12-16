import React from "react";
import githubLogo from "./GitHub_Logo.png";
import ExportedImage from "next-image-export-optimizer";
import { BASE_PATH } from "@/lib/utils/BasePath";

type Props = {};

const GitHubLink = ({}: Props) => {
  return (
    <a href="https://github.com/travis-the-human/gridfinity-tool-tray-generator" className="max-h-8">
      <ExportedImage
        className="object-contain relative dark:invert"
        src={githubLogo}
        basePath={BASE_PATH}
        alt={"GitHub Logo"}
        priority
        height={41}
        width={100}
      ></ExportedImage>
    </a>
  );
};

export default GitHubLink;
