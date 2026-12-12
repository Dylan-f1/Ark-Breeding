import type { ArkColor } from "@ark-breeding/core";
import { PawPrint } from "lucide-react";
import { ArkCreatureImage } from "~/components/colors/ark-image";
import type { RegionColor } from "~/components/colors/regions";

// the taming page has no creature colours: one neutral look for every species (D-27 images)
const NEUTRAL: RegionColor[] = [
  { index: 0, name: "Corps", color: { id: 1, name: "Vert forêt" } as ArkColor, hex: "#3f7a4a" },
  { index: 1, name: "Dos", color: { id: 2, name: "Ardoise" } as ArkColor, hex: "#2f4858" },
  { index: 2, name: "Ventre", color: { id: 3, name: "Sable" } as ArkColor, hex: "#c9b37e" },
];

const PAW = (
  <span
    aria-hidden="true"
    className="absolute inset-0 grid place-items-center bg-muted text-muted-foreground [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))]"
  >
    <PawPrint className="size-1/2" />
  </span>
);

/** The species as it looks in the game; a grey paw when it has no picture (`paw={false}`: nothing). */
export function TamingCreature({ name, className, paw = true }: { name: string; className?: string; paw?: boolean }) {
  return <ArkCreatureImage speciesName={name} regions={NEUTRAL} className={className} quiet missing={paw ? PAW : undefined} />;
}
