import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

/**
 * Changing page in the app does not reload it: nothing tells a screen reader that the page changed.
 * After each change of address (not on arrival), the new title is read out. Invisible. Mounted once
 * in the root, so that going from one layout to another (library → species) is announced too.
 */
export function RouteAnnouncer() {
  const { pathname } = useLocation();
  const [title, setTitle] = useState("");
  const arrived = useRef(false);
  useEffect(() => {
    if (!arrived.current) {
      arrived.current = true;
      return;
    }
    // the page title is set once the new page has rendered
    const timer = window.setTimeout(() => setTitle(document.title), 200);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  return (
    <p role="status" className="sr-only">
      {title}
    </p>
  );
}
