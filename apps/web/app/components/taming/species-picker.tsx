import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TamingCreature } from "~/components/taming/creature";
import { cn } from "~/lib/utils";

export interface SpeciesOption {
  id: string;
  label: string;
  /** Name of the species in the picture index (ASB display name). */
  imageName: string;
  /** Species with no figure here (no data, or a method other than KO or feeding). */
  unavailable: boolean;
  /** No calculation, but taming steps written from the wiki (D-42). */
  steps?: boolean;
}

const STEPS_TITLE = "Autre méthode : étapes à suivre";

const RECENT_KEY = "ark-taming-recent";
const RECENT_MAX = 5;

/** « Ptéranodon » matches « pteranodon »: no accent, no case. */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

interface Group {
  title: string;
  items: SpeciesOption[];
}

/**
 * D-41 redesign: species field you type into (no 181-line drop-down). Empty: the last species
 * picked, then all the ones that can be computed; typing narrows both lists. Species without a
 * calculation come last and say so. Keyboard: arrows, Enter, Escape.
 */
export function SpeciesPicker({ options, value, onChange }: { options: SpeciesOption[]; value: string; onChange: (id: string) => void }) {
  const uid = useId();
  const listId = `${uid}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const current = options.find((o) => o.id === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
      if (Array.isArray(saved)) setRecent(saved.filter((x): x is string => typeof x === "string"));
    } catch {
      // private browsing or damaged value: no recent list
    }
  }, []);

  const groups = useMemo<Group[]>(() => {
    const q = fold(query.trim());
    const match = (o: SpeciesOption) => !q || fold(o.label).includes(q);
    const byName = (a: SpeciesOption, b: SpeciesOption) => a.label.localeCompare(b.label, "fr");
    if (q) {
      // starts-with before contains, computable before the rest
      const hits = options.filter(match).sort((a, b) => Number(fold(b.label).startsWith(q)) - Number(fold(a.label).startsWith(q)) || byName(a, b));
      return [
        { title: "", items: hits.filter((o) => !o.unavailable) },
        { title: STEPS_TITLE, items: hits.filter((o) => o.steps) },
        { title: "Sans calcul pour l'instant", items: hits.filter((o) => o.unavailable && !o.steps) },
      ];
    }
    const recents = recent.map((id) => options.find((o) => o.id === id)).filter((o): o is SpeciesOption => !!o && (!o.unavailable || !!o.steps));
    return [
      { title: "Derniers choisis", items: recents },
      { title: "Toutes les espèces", items: options.filter((o) => !o.unavailable).sort(byName) },
      { title: STEPS_TITLE, items: options.filter((o) => o.steps).sort(byName) },
      { title: "Sans calcul pour l'instant", items: options.filter((o) => o.unavailable && !o.steps).sort(byName) },
    ];
  }, [options, query, recent]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  useEffect(() => setActive(0), [query, open]);

  const choose = (id: string) => {
    onChange(id);
    const next = [id, ...recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // no storage: the choice still counts
    }
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (flat.length ? (i + (e.key === "ArrowDown" ? 1 : flat.length - 1)) % flat.length : 0));
    } else if (e.key === "Enter" && open && flat[active]) {
      e.preventDefault();
      choose(flat[active]!.id);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  };

  // the option under the arrows stays in view
  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, uid]);

  // a picture is two PNG files tinted on a canvas: 181 of them at once would freeze the page, so only
  // the last picks and short search results get one
  const showImages = (g: Group) => g.title === "Derniers choisis" || (query.trim() !== "" && flat.length <= 8);
  let index = -1;
  return (
    <div className="relative">
      <label htmlFor={`${uid}-input`} className="text-sm text-muted-foreground">
        Espèce
      </label>
      <div className="flex items-center gap-3">
        {current && <TamingCreature name={current.imageName} className="size-10 shrink-0" />}
        <input
          ref={inputRef}
          id={`${uid}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && flat[active] ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          translate="no"
          value={open ? query : (current?.label ?? "")}
          placeholder={open ? (current?.label ?? "Chercher une espèce") : undefined}
          onFocus={(e) => {
            setOpen(true);
            e.currentTarget.select();
          }}
          onBlur={() => {
            setOpen(false);
            setQuery("");
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKey}
          title={current?.label}
          className="h-11 min-w-0 flex-1 border-b-2 border-primary bg-transparent text-xl font-semibold text-primary placeholder:text-primary/50"
        />
      </div>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Espèces"
          // keeps the focus in the field while an option is pressed
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 z-30 mt-1 max-h-80 overflow-y-auto border bg-popover"
        >
          {flat.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">Aucune espèce ne s'appelle ainsi.</p>}
          {groups.map(
            (g) =>
              g.items.length > 0 && (
                <div key={g.title || "hits"} role="group" aria-label={g.title || undefined}>
                  {g.title && <p className="sticky top-0 bg-popover px-3 pt-2 pb-1 text-xs tracking-wide text-muted-foreground uppercase">{g.title}</p>}
                  {g.items.map((o) => {
                    index += 1;
                    const i = index;
                    return (
                      <div
                        key={`${g.title}-${o.id}`}
                        id={`${uid}-opt-${i}`}
                        role="option"
                        aria-selected={o.id === value}
                        onClick={() => choose(o.id)}
                        onMouseMove={() => setActive(i)}
                        className={cn("flex min-h-11 cursor-pointer items-center gap-3 px-3 py-1.5", i === active && "bg-accent", o.id === value && "font-semibold text-primary")}
                      >
                        {showImages(g) && <TamingCreature name={o.imageName} className="size-8 shrink-0" />}
                        <span className="min-w-0 flex-1 truncate">{o.label}</span>
                        {o.unavailable && <span className="shrink-0 text-xs text-muted-foreground">{o.steps ? "étapes" : "sans calcul"}</span>}
                      </div>
                    );
                  })}
                </div>
              ),
          )}
        </div>
      )}
    </div>
  );
}
