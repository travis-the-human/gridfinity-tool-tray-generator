"use client";

import { Dictionary } from "@/app/dictionaries";
import React from "react";
import NavbarMenu from "./NavbarMenu";

type Props = {
  dictionary: Dictionary;
};

// The full menu bar is always shown across the top. On narrow windows the
// page keeps a minimum width and scrolls sideways instead of collapsing the
// menu into a hamburger button.
const Navbar = ({ dictionary }: Props) => {
  return (
    <div className="w-full z-40">
      <NavbarMenu dictionary={dictionary} />
    </div>
  );
};

export default Navbar;
