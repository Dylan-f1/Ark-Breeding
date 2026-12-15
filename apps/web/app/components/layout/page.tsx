import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { PANEL_CUT } from "~/components/taming/panel";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

/**
 * D-35: head of every page, as on the Library: narrow title, muted line under it, actions on the
 * right, and the way back above when the page is reached from another one.
 */
export function PageHeader(props: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { to: string; label: string };
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", props.className)}>
      {props.back && (
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={props.back.to}>
            <ArrowLeft className="size-4" aria-hidden /> {props.back.label}
          </Link>
        </Button>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {typeof props.title === "string" ? <PageTitle>{props.title}</PageTitle> : props.title}
          {props.subtitle && <p className="mt-1.5 text-muted-foreground [overflow-wrap:anywhere]">{props.subtitle}</p>}
        </div>
        {props.actions && <div className="flex flex-wrap gap-2">{props.actions}</div>}
      </div>
    </div>
  );
}

export function PageTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cn("text-4xl leading-none font-semibold text-balance [overflow-wrap:anywhere] [font-stretch:62%]", className)}>{children}</h1>;
}

/**
 * D-35: a panel of the game interface, like the Library's species: cut corners, head band with a
 * cyan filet (red for the irreversible actions), content below.
 */
export function Panel(props: {
  title?: ReactNode;
  /** Small line under the title. */
  description?: ReactNode;
  /** Right side of the head band. */
  actions?: ReactNode;
  tone?: "danger";
  id?: string;
  className?: string;
  bodyClassName?: string;
  children?: ReactNode;
}) {
  const headingId = props.id ? `${props.id}-titre` : undefined;
  return (
    <section aria-labelledby={headingId} className={cn("min-w-0 bg-card", PANEL_CUT, props.className)}>
      {props.title && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-4 gap-y-1 border-b-2 bg-panel-2 px-4 py-2.5",
            props.tone === "danger" ? "border-destructive" : "border-primary",
          )}
        >
          <h2 id={headingId} className="mr-auto min-w-0 text-2xl leading-tight font-semibold text-balance [overflow-wrap:anywhere] [font-stretch:65%]">
            {props.title}
          </h2>
          {props.actions}
          {props.description && <p className="basis-full text-sm text-muted-foreground">{props.description}</p>}
        </div>
      )}
      {props.children !== undefined && <div className={cn("px-4 py-3", props.bodyClassName)}>{props.children}</div>}
    </section>
  );
}

/** A flat gauge of the game (no rounded pill): mutation counters, timers. */
export function Gauge({ value, tone = "primary", label }: { value: number; tone?: "primary" | "danger"; label?: string }) {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <div
      className="h-1.5 overflow-hidden bg-panel-2"
      {...(label
        ? { role: "progressbar", "aria-label": label, "aria-valuenow": Math.round(pct), "aria-valuemin": 0, "aria-valuemax": 100 }
        : { "aria-hidden": true })}
    >
      <div className={cn("h-full", tone === "danger" ? "bg-destructive" : "bg-primary")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * D-35, point 37: while data loads, the panels stand empty in their place, without animation.
 * Screen readers hear "Chargement…".
 */
export function LoadingPanels({ className }: { className?: string }) {
  return (
    <div role="status" className={cn("space-y-3", className)}>
      <span className="sr-only">Chargement…</span>
      <div aria-hidden className="h-9 w-2/3 max-w-md bg-panel-2" />
      <div aria-hidden className={cn("h-28 bg-card", PANEL_CUT)} />
      <div aria-hidden className={cn("h-28 bg-card", PANEL_CUT)} />
    </div>
  );
}
