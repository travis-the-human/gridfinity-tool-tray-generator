"use client";

import { Dictionary } from "@/app/dictionaries";
import React from "react";
import navbarPaths from "./NavbarPaths";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Version from "../Version";

type Props = {
  dictionary: Dictionary;
};

const NavbarMenu = ({ dictionary }: Props) => {
  const pathname = usePathname();
  const paths = navbarPaths(dictionary);

  return (
    <div className="border-b border-black dark:border-white bg-white dark:bg-black">
      <ul className="list-image-none flex flex-row items-center px-4 whitespace-nowrap">
        {paths.map((it) => {
          return (
            <li
              key={it.path}
              className={`mx-1 ${pathname == it.path ? "underline" : ""}`}
            >
              {/* Link adds the site's base path (GitHub Pages subfolder). */}
              <Link
                className="block cursor-pointer px-3 py-2"
                href={it.path}
                aria-current={pathname == it.path ? "page" : "false"}
              >
                {it.name}
              </Link>
            </li>
          );
        })}

        <Version></Version>
      </ul>
    </div>
  );
};

export default NavbarMenu;
