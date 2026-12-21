import { withBasePath } from "@/lib/utils/BasePath";

type Props = {
  // Path under public/, e.g. "/guide-images/p1-home.jpg".
  src: string;
  alt: string;
  caption?: string;
  // Drawings are shown smaller than screenshots.
  small?: boolean;
};

// An image on the instruction pages; click to open it full size.
const Figure = ({ src, alt, caption, small }: Props) => (
  <figure className={"my-4 mx-auto " + (small ? "max-w-md" : "max-w-3xl")}>
    <a href={withBasePath(src)} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={withBasePath(src)}
        alt={alt}
        loading="lazy"
        className="w-full h-auto rounded-md border border-black/20 dark:border-white/30"
      />
    </a>
    {caption && <figcaption className="text-sm opacity-70 mt-1 text-center">{caption}</figcaption>}
  </figure>
);

export default Figure;
