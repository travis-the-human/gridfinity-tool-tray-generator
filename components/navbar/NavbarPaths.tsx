import { Dictionary } from "@/app/dictionaries";

const navbarPaths = (dictionary: Dictionary): NavbarPath[] => {
  return [
    {
      path: "/",
      name: dictionary.homepage,
    },
    {
      path: "/contours",
      name: dictionary.contours.title,
    },
    {
      path: "/projects",
      name: dictionary.models.title,
    },
    {
      path: "/calibration-sheet",
      name: dictionary.calibrationSheet.title,
    },
    {
      path: "/instructions",
      name: dictionary.instructions.title,
    },
    {
      path: "/about",
      name: dictionary.about.title,
    },
  ];
};

export type NavbarPath = {
  path: string;
  name: string;
};

export default navbarPaths;
