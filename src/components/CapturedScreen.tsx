import { useEffect, useRef, useState } from "react";
import { loadRouteHTML, type RouteKey } from "@/captured-routes";
import tamaguiCSS from "@/captured/tamagui.css?raw";

/**
 * Renders one captured Benable screen inside an iframe.
 *
 * Rationale for the iframe over inline injection:
 *  - The captured DOM is the *runtime output* of Tamagui + react-native-web,
 *    which assumes (a) the body is the viewport (100vw × 100vh, overflow
 *    hidden), and (b) Tamagui's CSS variables / classes live at document
 *    root. Injecting into a div in our React app breaks both: our `#root`
 *    sits inside our own layout, and Tamagui rules like `r-13awgt0` (RNW's
 *    `flex:1`) cascade unpredictably when the container is sized differently.
 *  - Inside an iframe we have a separate document. We set <html>/<body> to
 *    iPhone viewport size and let Tamagui's flex chain resolve exactly the
 *    way it did in the original capture.
 *  - As a bonus: absolutely-positioned images that wanted to fill the
 *    viewport now only fill the iframe — they can't bleed outside the phone
 *    frame.
 *
 * srcdoc carries the full HTML document (Tamagui CSS + per-route markup) so
 * the iframe loads synchronously without an extra network roundtrip.
 */

const FONT_BASE = (() => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return base;
})();

// Pre-substitute the font URL placeholder once at module load.
const RESOLVED_CSS = tamaguiCSS.replaceAll("/__BASE__/", `${FONT_BASE}/`);

function buildDocument(innerHTML: string): string {
  // Build a complete HTML document for the iframe.
  // <html> + body get 100% height so the captured Tamagui flex chain works.
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        height: 100%;
        width: 100%;
        overflow: hidden;
        background: #FFFFFF;
        font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
      }
      ${RESOLVED_CSS}
      /* Hide any staging banner that survives preprocessing. */
      [class*="_pos-fixed"][class*="_zi-1000"][class*="_t-0px"] { display: none !important; }
    </style>
  </head>
  <body>${innerHTML}</body>
</html>`;
}

export function CapturedScreen({ routeKey }: { routeKey: RouteKey }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [doc, setDoc] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setDoc(null);
    loadRouteHTML(routeKey)
      .then((html) => {
        if (cancelled) return;
        setDoc(buildDocument(html));
        setStatus("ready");
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setErr(e.message);
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [routeKey]);

  return (
    <div
      className="benable-captured-root"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "hidden",
        background: "#FAFAFA",
      }}
    >
      {status === "loading" && (
        <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
          Loading {routeKey}…
        </div>
      )}
      {status === "error" && (
        <div className="flex h-full w-full items-center justify-center p-8 text-sm text-destructive">
          Failed to load {routeKey}: {err}
        </div>
      )}
      {doc && (
        <iframe
          ref={iframeRef}
          title={routeKey}
          srcDoc={doc}
          // Lock down — captured DOM has no JS, no need for any sandbox perms.
          sandbox="allow-same-origin"
          style={{
            width: "100%",
            height: "100%",
            border: 0,
            display: "block",
          }}
        />
      )}
    </div>
  );
}
