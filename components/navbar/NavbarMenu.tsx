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
    <nav className="nav">
      {paths.map((it) => (
        <Link
          key={it.path}
          href={it.path}
          aria-current={pathname == it.path ? "page" : undefined}
        >
          {it.name}
        </Link>
      ))}
      <Version></Version>
    </nav>
  );
};

export default NavbarMenu;
