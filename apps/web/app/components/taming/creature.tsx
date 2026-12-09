import type { ArkColor } from "@ark-breeding/core";
import { ArkCreatureImage } from "~/components/colors/ark-image";
import type { RegionColor } from "~/components/colors/regions";

// the taming page has no creature colours: one neutral look for every species (D-27 images)
const NEUTRAL: RegionColor[] = [
  { index: 0, name: "Corps", color: { id: 1, name: "Vert forêt" } as ArkColor, hex: "#3f7a4a" },
  { index: 1, name: "Dos", color: { id: 2, name: "Ardoise" } as ArkColor, hex: "#2f4858" },
  { index: 2, name: "Ventre", color: { id: 3, name: "Sable" } as ArkColor, hex: "#c9b37e" },
];

/** The species as it looks in the game; nothing at all when it has no picture. */
export function TamingCreature({ name, className }: { name: string; className?: string }) {
  return <ArkCreatureImage speciesName={name} regions={NEUTRAL} className={className} quiet />;
}
