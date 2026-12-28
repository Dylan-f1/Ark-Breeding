import { Check, Zap } from "lucide-react";
import { foodLabel } from "~/lib/food-names";
import { itemIcon } from "~/lib/item-icons";
import { formatDuration as fd } from "~/lib/species-page";
import { cn } from "~/lib/utils";
import type { FoodRow } from "./food-results";
import { ItemIcon } from "./item-icon";

const n = (v: number) => v.toLocaleString("fr-FR");
// narrow Saira: "extraordinaires" holds in a cell of a 360 px phone
const NAME = "line-clamp-2 w-full leading-tight break-words hyphens-auto [font-stretch:75%]";

/** What a screen reader says for a slot: the whole name first, then the figures. */
function slotName({ name, result, fastest }: FoodRow): string {
  const meal = result.quantity > 1 ? ` par repas de ${result.quantity}` : "";
  return `${foodLabel(name)} : ${n(result.pieces)} à donner${meal}, temps ${fd(result.seconds)}${fastest ? ", le plus rapide" : ""}`;
}

/**
 * The foods as inventory slots, in the order given: picture, how many, how long, name. An item with
 * no picture shows its name in the picture's place. Native radios: arrows move and pick.
 */
export function FoodGrid({ rows, current, onPick }: { rows: FoodRow[]; current: FoodRow; onPick: (name: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm text-muted-foreground">Toutes les nourritures, de la plus efficace à la moins efficace</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
        {rows.map((row) => {
          const checked = row === current;
          const picture = itemIcon(row.name) !== null;
          const label = foodLabel(row.name);
          return (
            <label
              key={row.name}
              title={label}
              className={cn(
                "relative flex min-h-28 min-w-0 cursor-pointer flex-col items-center gap-0.5 border px-1 py-2 text-center hover:bg-accent",
                // drawn inside the slot: the cut corners of the panel would clip anything outside
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-foreground",
                checked ? "border-primary bg-primary/10 ring-2 ring-primary ring-inset" : "border-input",
              )}
            >
              <input type="radio" name="nourriture" checked={checked} onChange={() => onPick(row.name)} aria-label={slotName(row)} className="sr-only" />
              {/* the picked slot also wears a tick: not told by colour alone */}
              {checked && (
                <span aria-hidden="true" className="absolute top-0 right-0 grid size-4 place-items-center bg-primary text-primary-foreground">
                  <Check className="size-3" />
                </span>
              )}
              <span className="flex h-12 w-full items-center justify-center">
                {picture ? <ItemIcon name={row.name} size={48} /> : <span className={cn(NAME, "text-sm font-semibold")}>{label}</span>}
              </span>
              <span className="text-2xl leading-none font-semibold tabular-nums">
                {n(row.result.pieces)}
                {row.result.quantity > 1 && <span className="ml-1 text-xs font-normal text-muted-foreground">par {row.result.quantity}</span>}
              </span>
              <span className="flex items-center gap-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {row.fastest && <Zap aria-hidden="true" className="size-3 text-primary" />}
                {fd(row.result.seconds)}
              </span>
              {picture && <span className={cn(NAME, "text-xs")}>{label}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
