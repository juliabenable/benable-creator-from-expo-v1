# Engineering asks — for the Benable mobile team

> Context: we (Julia + Claude) scraped the Expo Web staging build at
> `https://benable--oblk3lwrkg.expo.app` and rebuilt 25 creator-flow screens
> as a separate, iteratable prototype. Live at
> [juliabenable.github.io/benable-creator-from-expo-v1](https://juliabenable.github.io/benable-creator-from-expo-v1/).
> Source in this repo. Everything works **structurally** — routing, the
> floating dev navigator, captured HTML loading per route. The hangup is
> **visual fidelity**, and that's where the engineer's help would unblock us
> faster than anything we can do from outside.

This doc lists what would help, ranked by impact. Most asks are small and
mostly read-only — the goal is to send a few useful things back, not to
rebuild anything on your side.

---

## TL;DR — the single biggest unblock

**Read access to the Benable RN/Expo source repo** (or just the `app/`,
`components/`, and design-system folders if the rest is sensitive).

With source, we replace `outerHTML` scraping with real React components that
already know how to size themselves. Everything downstream — the visual
drift below, the API for swapping in mock data, customizing screens for
prototypes — becomes a normal React project.

If repo access isn't possible, the next-best ask is in §3 below: a tiny
capture script we can run inside your staging build that bakes the runtime
layout into the static DOM.

---

## 1. The root cause of the visual drift

You can skip this if you trust the asks below — it's here so your team can
sanity-check the diagnosis.

When we scrape `document.documentElement.outerHTML` from your Expo Web
staging build, we get all the **markup** and all the **Tamagui atomic CSS**
(478KB inline `<style>`). That's enough to render most things correctly.

What we **don't** get: properties that `react-native-web` sets on element
wrappers at runtime via JS. Specifically, RNW's `<Image>` component reads
its `style` prop after mount, measures the viewport, and applies resolved
`width` / `height` to its wrapper `<div>` via the CSSOM — not via inline
`style` attributes that would serialize into `outerHTML`.

So in every scraped screen we end up with structures like:

```html
<div class="">                                <!-- wrapper, no class, no style -->
  <img style="position:absolute; inset:0;
              width:100%; height:100%;
              object-fit:cover" src="..." />
</div>
```

Without the wrapper's runtime-set dimensions, the IMG's `inset:0` cascades
up to the nearest positioned ancestor — usually the entire viewport. A
32×32 avatar then renders at 393×852.

This affects every image on every screen, and probably some `ScrollView` and
aspect-ratio containers too. It's not a problem in your staging build
because RN web is alive and running — it only bites when we try to inject
the snapshot statically.

## 2. What we already captured (so you don't redo any of it)

`https://benable--oblk3lwrkg.expo.app` logged in as
`nisarg@beneble.org` / `asdasd`, captured Playwright `outerHTML` + accessibility
snapshot + full-page PNG per screen:

```
Tabs:           /discover, /notifications, /global-search, /bookmarks
Profile:        /profile (empty), /bernadette (populated),
                /bernadette/lists/skincare-must-have
Settings:       /dashboard, /dashboard/insights, /dashboard/cashback, /settings
Brand Collabs:  /brand-collabs (Active + New + Finished tab states)
Campaign flow:  the full 9-state Step-8 walkthrough:
                  1. respond_to_invite          → Accept & Commit
                  2. select_product             → Pick a SKU
                  3. confirm_address            → Yup looks good
                  4a. awaiting_tracking         → "Product is on its way"
                  4b. shipped, mark received    → "Do you have the product?"
                  5a. content prompt
                  5b. /campaign/{id}/add-content form
                  5c. draft ready, Submit for Review
                  6.  content under review      ← admin gate
                  7.  changes requested         ← admin gate
                  8.  publish / paste live link
                  9.  congrats
```

Full pipeline (capture → preprocess → routes) is documented in this repo's
README.

## 3. Asks, ranked

### 🥇 Highest impact (any one of these solves it)

**A) Read access to the RN/Expo source repo.** Even `app/`, `components/`,
`design-system/`, and `theme/` would unblock us.

**B) A "bake-layout" capture script we can run in your staging app.**
Effectively a couple of lines I'd run in DevTools that walks the DOM and
inlines `getBoundingClientRect()` on every layout-significant element as a
`style="position:absolute; left:Xpx; top:Ypx; width:Wpx; height:Hpx"`. Result:
captured HTML that renders correctly as a static page because the layout is
baked in. I can write the script; the ask is just **green-light to run it**
on staging and walk the screens we need.

**C) An exported component reference.** If you have Storybook, a Figma →
code spec, or any "here's every component with its variants" doc, that
unblocks componentizing the highest-traffic screens (Discover, Campaign
flow, Profile) directly in React.

### 🥈 Big help (combine to approach repo-access value)

**D) JS bundle source maps.** Currently your bundle at
`/_expo/static/js/web/index-5c183e76dc7d175e2178e35fc06c637b.js` ships
without sourcemaps. With them, I can extract component-level code (e.g.
`CampaignCard`, `RecCard`, `BButton`) and rebuild from there.

**E) Design system token export.** The Tamagui theme — colors, spacing,
typography, radii, shadows. CSS variables, JSON, anything. Saves us
inferring them from rendered DOM.

**F) Component prop reference for the ones we obviously need to rebuild:**
`<BButton>` (every variant — saw `is_BButton` classes everywhere),
`<CircularActionButton>`, the campaign step-progress bar, the rec card,
the list card, the tab bar.

### 🥉 Useful (small asks, big convenience)

**G) Demo accounts in non-empty states.** `nisarg@beneble.org` works but:
- Profile is empty (Lists 0)
- Dashboard hits 401 on `/api/brand_collabs/v1/creator/profile`
- We can't capture the populated-profile + populated-bookmarks + active-
  campaign states from one account

Either pump up nisarg, or hand us a second creator login with rich data.

**H) The "Step 1 through Step 9" named campaigns.** You gave us Step 8 and
we walked it end-to-end with admin help. If you also have the other 7 in
specific states permanently parked, we could capture all branch states
(e.g. the "changes requested" branch vs the "approved cleanly" branch)
without admin intervention.

**I) Public-asset URLs.** Stuff like the empty-state illustrations, the
campaign-step icons, the Pikora-style brand placeholders — anywhere we can
mirror or hot-link from?

**J) Sign-in flow re-scrape.** Our `/sign-in` capture is actually the
"Something went wrong" page from a buggy click during scraping. If you can
just paste us the markup of the real `/sign-in` route, that's 30 seconds
of saved re-scrape time on our side.

### 🌙 Long-shot but transformative

**K) SSR / static-export mode for staging.** If Expo Router can render
routes to HTML server-side (some versions of `expo-router` support this
with `EXPO_USE_STATIC=1`), that gives us layout-baked HTML for free.
Probably not worth setting up just for us, but if it already exists, point
us at the URL.

**L) Storybook hosted somewhere.** Even a private link.

## 4. What we don't need

- Production data dumps. We're working in a prototype, mock data is fine.
- Real user emails, photos, names beyond what's already in the staging seed
  data we captured.
- Backend / API access — we don't call your APIs from the prototype, we
  inject static markup.
- The native iOS app build. Expo Web at staging covers us.

## 5. Specific yes/no questions

If you only have time for these, that helps narrow the next round:

1. Is there a Storybook for the design system components? Where?
2. Does the design system have a public-or-internal docs page? Link?
3. Are there RN Web component snapshot tests checked into the repo? They'd
   give us exactly the layout-baked DOM we need.
4. Is the Expo build configured with sourcemaps in any environment we can
   point Playwright at?
5. Could the staging build also expose a `?bakeLayout=1` query param that
   inlines `getBoundingClientRect()` on render, behind a feature flag? (We
   could PR this if you'd accept it.)
6. What's the Tamagui theme exported as? CSS vars? A TS module? Both?

## 6. References

- This repo: https://github.com/juliabenable/benable-creator-from-expo-v1
- Live deploy:
  https://juliabenable.github.io/benable-creator-from-expo-v1/
- Captured raw scrapes (not in repo, sits in
  `/Users/julia/Documents/Benable Coding/.recon/expo-capture/`): 25 HTML +
  PNG pairs, an `accessibility.yml` per route, and a `sitemap.md`
  enumerating all 89 Expo Router routes.
- Capture flow + preprocessor: see this repo's README + `scripts/process-captures.py`.

---

If you can only do one thing → §3 ask A or B.
If you can do two → A or B, plus G (richer demo accounts).
If you have an hour → answer §5.

Thanks!
