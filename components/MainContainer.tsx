"use client";

import { usePathname } from "next/navigation";
import React, { ReactNode } from "react";

// Screens that show a 3D view or a photo use the full window width.
const WIDE_PATHS = ["/project", "/tool-details"];

const MainContainer = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const wide = WIDE_PATHS.some((it) => pathname == it || pathname?.startsWith(it + "/"));
  return (
    <main
      className={
        "flex min-h-full flex-col items-center justify-between " +
        (wide ? "px-3 py-2" : "p-4")
      }
    >
      <div
        className={
          "z-10 w-full items-center justify-between " +
          (wide ? "max-w-none" : "page-narrow")
        }
      >
        {children}
      </div>
    </main>
  );
};

export default MainContainer;
