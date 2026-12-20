import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { useSyncExternalStore } from "react";

import type { Route } from "./+types/root";
import { LoadingPanels, Panel } from "~/components/layout/page";
import { RouteAnnouncer } from "~/components/layout/route-announcer";
import { Button } from "~/components/ui/button";
import { Toaster } from "~/components/ui/sonner";
import { SITE_NAME } from "~/lib/site";
import "./app.css";

// The text font is found in the stylesheet only once it is read: asking for it at the top of the
// page saves a round trip before the first text is drawn (ENF-01, LCP). Latin file only: the
// extended one is fetched when a page needs a character from it.
export function links(): Route.LinkDescriptors {
  return [{ rel: "preload", href: "/fonts/saira-latin.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" }];
}

// Default title and description, for what has no page of its own: the HTML sent before the app
// starts (home page, legal notice) and unknown addresses. Every page overrides them.
export function meta({}: Route.MetaArgs) {
  return [
    { title: `${SITE_NAME} — élevage et apprivoisement pour ARK Survival Ascended` },
    {
      name: "description",
      content: "Extracteur de stats, bibliothèque partagée par tribu, plan d'élevage et calculateur d'apprivoisement pour ARK Survival Ascended.",
    },
  ];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />
        {/* D-35: one dark theme; the status bar takes the colour of the rail at the top */}
        <meta name="theme-color" content="#142632" />
        <meta name="color-scheme" content="dark" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster richColors closeButton containerAriaLabel="Notifications" toastOptions={{ closeButtonAriaLabel: "Fermer la notification" }} />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <Outlet />
      <RouteAnnouncer />
    </>
  );
}

export function HydrateFallback() {
  return (
    <main className="w-full p-4 pt-16 md:px-6 lg:px-8">
      <LoadingPanels />
    </main>
  );
}

// false while hydrating the HTML served by the Worker, true on every client render after that
const noopSubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // An unknown URL gets the SPA fallback (index.html, pre-rendered with HydrateFallback) while
  // the client router starts straight on this 404: render the fallback first so the hydration
  // matches, then the error.
  const hydrated = useHydrated();
  if (!hydrated) return <HydrateFallback />;

  // D-35, point 37: an unknown address, in a panel with the ways out
  if (isRouteErrorResponse(error) && error.status === 404)
    return (
      <main className="w-full p-4 pt-16 md:px-6 lg:px-8">
        <h1 className="sr-only">Page introuvable</h1>
        <Panel title="Page introuvable" className="max-w-xl" bodyClassName="space-y-3">
          <p>Cette adresse ne mène nulle part.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <a href="/bibliotheque">Bibliothèque</a>
            </Button>
            <Button asChild size="sm" variant="outline">
              <a href="/especes">Espèces</a>
            </Button>
          </div>
        </Panel>
      </main>
    );

  let message = "Oups !";
  let details = "Une erreur inattendue est survenue.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Erreur";
    details =
      error.status === 404 ? "Cette page n'existe pas." : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="w-full p-4 pt-16 md:px-6 lg:px-8">
      <h1 className="text-4xl leading-none font-semibold [font-stretch:62%]">{message}</h1>
      <p className="mt-2 text-muted-foreground">{details}</p>
      {stack && (
        <pre className="w-full overflow-x-auto p-4">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
