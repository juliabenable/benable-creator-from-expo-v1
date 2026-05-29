import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ROUTES, type RouteSpec } from "@/captured-routes";

/**
 * Floating dev navigator (top-left).
 *
 * Collapsible. Lists every captured route grouped by section. Highlights the
 * current path. Renders outside the captured DOM so it never collides with
 * the iOS-style chrome of the Benable app.
 */

function groupRoutes(routes: RouteSpec[]) {
  const out: Record<string, RouteSpec[]> = {};
  for (const r of routes) {
    (out[r.group] ||= []).push(r);
  }
  return out;
}

const GROUPED = groupRoutes(ROUTES);
const GROUP_ORDER = ["Auth", "Tabs", "Profile", "Settings", "Brand Collabs", "Campaign flow"];

export function DevNavigator() {
  const [open, setOpen] = useState(true);
  const { pathname } = useLocation();

  return (
    <div className="fixed left-4 top-4 z-[1000000] max-h-[calc(100vh-2rem)] overflow-hidden rounded-xl border border-border bg-white/95 shadow-xl backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 border-b border-border px-3 py-2 text-left"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Benable creator
        </span>
        <span className="text-[10px] text-muted-foreground">{open ? "—" : "+"}</span>
      </button>

      {open && (
        <div className="max-h-[80vh] overflow-y-auto p-2 pt-0">
          {GROUP_ORDER.filter((g) => GROUPED[g]).map((groupName) => (
            <div key={groupName} className="mt-2">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {groupName}
              </div>
              <div className="flex flex-col gap-0.5">
                {GROUPED[groupName].map((r) => {
                  const active = pathname === r.path;
                  return (
                    <Link
                      key={r.key}
                      to={r.path}
                      className={`min-w-[230px] rounded-md px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-accent"
                      }`}
                    >
                      {r.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
