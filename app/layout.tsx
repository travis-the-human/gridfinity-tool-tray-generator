import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import "./theme.css";
import { LoadingProvider } from "@/context/LoadingContext";
import { getDictionary } from "./dictionaries";
import dynamic from "next/dynamic";
import Navbar from "@/components/navbar/Navbar";
import MainContainer from "@/components/MainContainer";
import { ErrorProvider } from "@/components/error/ErrorContext";
import { withBasePath } from "@/lib/utils/BasePath";

const IndexedDbContext = dynamic(() => import("@/db/IndexedDbContext"), {
  ssr: false,
});
const DetailsProvider = dynamic(() => import("@/context/DetailsContext"), {
  ssr: false,
});

export const metadata: Metadata = {
  title: "Gridfinity Tool Tray Generator",
  description: "Photograph or trace your tools and make 3D-printable Gridfinity organizers with a pocket for each tool",
  manifest: withBasePath("/manifest.json"),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const dictionary = await getDictionary("en");

  return (
    <html lang="en">
      <body className="app">
        <Navbar dictionary={dictionary} />
        <MainContainer>
          <LoadingProvider dictionary={dictionary}>
            <IndexedDbContext></IndexedDbContext>

            <ErrorProvider dictionary={dictionary}>
              <DetailsProvider>{children}</DetailsProvider>
            </ErrorProvider>
          </LoadingProvider>
        </MainContainer>
      </body>
    </html>
  );
}
