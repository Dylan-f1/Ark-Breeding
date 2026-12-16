import { colorToHex, type ArkColor } from "@ark-breeding/core";
import wild from "@ark-breeding/core/data/wild-colors-asa.json";
import { PawPrint } from "lucide-react";
import { useSyncExternalStore } from "react";
import { ArkCreatureImage } from "~/components/colors/ark-image";
import type { RegionColor } from "~/components/colors/regions";

// D-35, choice of 15/12/2026: on the public pages a species wears wild colours, region by region (the
// colours ASB lists for it), drawn again at each visit. The draw is kept for the whole visit, so a
// species page shows the same colours as its tile in the list.

const PALETTE = wild.palette as Record<string, number[]>;
const WILD = wild.species as Record<string, (number[] | null)[]>;

/** Species without wild colours in ASB keep one neutral look. */
const NEUTRAL: RegionColor[] = [
  { index: 0, name: "Corps", color: { id: 1, name: "Vert forêt" } as ArkColor, hex: "#3f7a4a" },
  { index: 1, name: "Dos", color: { id: 2, name: "Ardoise" } as ArkColor, hex: "#2f4858" },
  { index: 2, name: "Ventre", color: { id: 3, name: "Sable" } as ArkColor, hex: "#c9b37e" },
];

// one draw per visit: set when the app starts in the browser, a new page load draws again
let visitSeed: number | null = null;
const clientSeed = () => (visitSeed ??= Math.floor(Math.random() * 2 ** 31));
const subscribe = () => () => {};
/** 0 while pre-rendering and hydrating (same markup as the static page), then the visit's draw. */
function useVisitSeed() {
  return useSyncExternalStore(subscribe, clientSeed, () => 0);
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function wildRegions(name: string, seed: number): RegionColor[] {
  const regions = WILD[name];
  if (!regions) return NEUTRAL;
  return regions.flatMap((ids, index) => {
    if (!ids?.length) return [];
    const id = ids[hash(`${name}:${index}:${seed}`) % ids.length]!;
    const rgba = PALETTE[id];
    if (!rgba) return [];
    const color = { id, name: "", rgba } as unknown as ArkColor;
    return [{ index, name: `Région ${index}`, color, hex: colorToHex(color) }];
  });
}

const PAW = (
  <span
    aria-hidden="true"
    className="absolute inset-0 grid place-items-center bg-muted text-muted-foreground [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))]"
  >
    <PawPrint className="size-1/2" />
  </span>
);

/** The species as it looks in the game, in wild colours; a grey paw when it has no picture (`paw={false}`: nothing). */
export function TamingCreature({ name, className, paw = true }: { name: string; className?: string; paw?: boolean }) {
  const seed = useVisitSeed();
  return <ArkCreatureImage speciesName={name} regions={wildRegions(name, seed)} className={className} quiet missing={paw ? PAW : undefined} label={name} />;
}
