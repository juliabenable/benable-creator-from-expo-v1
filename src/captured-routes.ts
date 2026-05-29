/**
 * Single source of truth for every captured screen.
 *
 * Keys must match the filename stems in `src/captured/<key>.html`.
 * The order here is the order shown in the dev navigator.
 *
 * The actual HTML strings are loaded lazily via `import.meta.glob` so each
 * route lands in its own JS chunk — important because each captured screen
 * carries ~800KB of Tamagui-emitted markup.
 */

export type RouteKey =
  | "sign-in"
  | "discover"
  | "notifications"
  | "profile"
  | "user-profile"
  | "list-detail"
  | "global-search"
  | "bookmarks"
  | "dashboard"
  | "dashboard-insights"
  | "dashboard-cashback"
  | "settings"
  | "brand-collabs"
  | "campaign-respond-to-invite"
  | "campaign-product-selection"
  | "campaign-delivery-confirm"
  | "campaign-delivery-awaiting"
  | "campaign-delivery-shipped"
  | "campaign-content-prompt"
  | "campaign-add-content"
  | "campaign-content-submitted"
  | "campaign-under-review"
  | "campaign-changes-requested"
  | "campaign-time-to-post"
  | "campaign-congrats";

export interface RouteSpec {
  key: RouteKey;
  /** React Router URL. */
  path: string;
  /** Label used in the dev navigator. */
  label: string;
  /** Section in the dev navigator (for grouping). */
  group: "Auth" | "Tabs" | "Profile" | "Settings" | "Brand Collabs" | "Campaign flow";
}

export const ROUTES: RouteSpec[] = [
  // Auth
  { key: "sign-in",                    path: "/sign-in",                                       label: "Sign in",            group: "Auth" },

  // Main app tabs
  { key: "discover",                   path: "/discover",                                      label: "Discover",           group: "Tabs" },
  { key: "notifications",              path: "/notifications",                                 label: "Notifications",      group: "Tabs" },
  { key: "global-search",              path: "/global-search",                                 label: "Search",             group: "Tabs" },
  { key: "bookmarks",                  path: "/bookmarks",                                     label: "Bookmarks",          group: "Tabs" },

  // Profile / lists
  { key: "profile",                    path: "/profile",                                       label: "Your profile (empty)", group: "Profile" },
  { key: "user-profile",               path: "/bernadette",                                    label: "Bernadette (populated)", group: "Profile" },
  { key: "list-detail",                path: "/bernadette/lists/skincare-must-have",           label: "List detail",        group: "Profile" },

  // Dashboard
  { key: "dashboard",                  path: "/dashboard",                                     label: "Dashboard",          group: "Settings" },
  { key: "dashboard-insights",         path: "/dashboard/insights",                            label: "Insights",           group: "Settings" },
  { key: "dashboard-cashback",         path: "/dashboard/cashback",                            label: "Cashback",           group: "Settings" },
  { key: "settings",                   path: "/settings",                                      label: "Settings",           group: "Settings" },

  // Brand Collabs
  { key: "brand-collabs",              path: "/brand-collabs",                                 label: "Brand Collabs (Active)", group: "Brand Collabs" },

  // Campaign flow — Step 8 walkthrough, in canonical order
  { key: "campaign-respond-to-invite", path: "/campaign/78",                                   label: "1. Respond to invite",   group: "Campaign flow" },
  { key: "campaign-product-selection", path: "/campaign/78/product",                           label: "2. Product selection",   group: "Campaign flow" },
  { key: "campaign-delivery-confirm",  path: "/campaign/78/delivery",                          label: "3. Confirm address",     group: "Campaign flow" },
  { key: "campaign-delivery-awaiting", path: "/campaign/78/awaiting-tracking",                 label: "4a. Product on its way", group: "Campaign flow" },
  { key: "campaign-delivery-shipped",  path: "/campaign/78/shipped",                           label: "4b. Shipped, mark received", group: "Campaign flow" },
  { key: "campaign-content-prompt",    path: "/campaign/78/content",                           label: "5a. Content upload prompt", group: "Campaign flow" },
  { key: "campaign-add-content",       path: "/campaign/78/add-content",                       label: "5b. Add Content form",   group: "Campaign flow" },
  { key: "campaign-content-submitted", path: "/campaign/78/ready-to-submit",                   label: "5c. Draft ready",        group: "Campaign flow" },
  { key: "campaign-under-review",      path: "/campaign/78/under-review",                      label: "6. Under review",        group: "Campaign flow" },
  { key: "campaign-changes-requested", path: "/campaign/78/changes-requested",                 label: "7. Changes requested",   group: "Campaign flow" },
  { key: "campaign-time-to-post",      path: "/campaign/78/time-to-post",                      label: "8. Time to post",        group: "Campaign flow" },
  { key: "campaign-congrats",          path: "/campaign/78/congrats",                          label: "9. Congrats!",           group: "Campaign flow" },
];

/**
 * Vite glob of every captured HTML, keyed by route name.
 *
 * `import: 'default'` returns the raw string directly when awaited.
 * `query: '?raw'` tells Vite to treat the .html as a raw text resource.
 */
const htmlModules = import.meta.glob("./captured/*.html", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

export function loadRouteHTML(key: RouteKey): Promise<string> {
  const path = `./captured/${key}.html`;
  const loader = htmlModules[path];
  if (!loader) {
    return Promise.reject(new Error(`No captured HTML for route ${key}`));
  }
  return loader();
}

/**
 * Default landing when the user hits `/` — pick something interesting rather
 * than the empty sign-in or profile.
 */
export const DEFAULT_ROUTE: RouteKey = "discover";
