import Image from "next/image";
import { PICTURES } from "@/content/pictures";

/** A picture from the collection. A missing one becomes a plain panel with the outline of a house, never a broken image. */
export function Picture({ name, sizes, first, plain }: { name: string; sizes: string; first?: boolean; plain?: boolean }) {
  const picture = PICTURES[name];
  if (!picture) return <span className="no-picture" aria-hidden="true"><svg viewBox="0 0 120 100"><path d="M8 52 60 10l52 42M22 42v50h76V42M22 66h76M60 66v26" /></svg></span>;
  return <Image src={`/images/${name}.webp`} alt={plain ? "" : picture.alt} width={picture.width} height={picture.height} sizes={sizes} preload={first} loading={first ? undefined : "lazy"} fetchPriority={first ? "high" : undefined} />;
}
