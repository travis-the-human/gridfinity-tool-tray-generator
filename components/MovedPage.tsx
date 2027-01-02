"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// An old address (from a bookmark or a link) sends the visitor on to the
// page's current one, keeping what follows "?" (which tool or project).
const MovedPage = ({ to }: { to: string }) => {
  const router = useRouter();
  useEffect(() => {
    router.replace(to + window.location.search + window.location.hash);
  }, [router, to]);
  return <p className="muted">This page has moved to {to}…</p>;
};

export default MovedPage;
