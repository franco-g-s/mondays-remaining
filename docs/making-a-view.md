# Making your own view

Every home view answers the same question in its own picture: *you have lived this share of your
`horizonYears`; what does that look like?* A view gets that share (and your config and today's
date) and returns a PNG. Adding one is a module, a line in the registry, a test and a gallery image.

## 1. The interface

`src/views/registry.ts`:

```ts
type ViewContext = {
  width: number; height: number;   // the phone's pixels
  cfg: Config;                     // the loaded config (birthDate, horizonYears, usableYears, ...)
  today: CivilDate;                // in the viewer's time zone
  fraction: number;                // share of the horizon lived, 0-1, in whole weeks
  weeksLived: number;
};

type View = {
  id: string;                      // what `rotation`, `overrides` and ?view= use
  title: string;                   // the name in the README and gallery
  picture: boolean;                // true for pictures (the rabbit sayings are false)
  unavailable(cfg): string | null; // null if this config can show it, else why not
  render(ctx: ViewContext): Buffer;
};
```

`unavailable` is how a view says it needs something in the config. The race view returns
`'needs a race block'` without one, and the config check turns that into
`config: rotation race needs a race block`.

## 2. A minimal view

`src/views/coin.ts`, a coin that is filled up to the share of life lived:

```ts
import type { View } from './registry.ts';
import { stage, page, textBlock, COLORS, f1 } from '../render/stage.ts';
import { svgToPng } from '../render/png.ts';

export function coinViews(): View[] {
  return [{
    id: 'coin', title: 'Coin', picture: true, unavailable: () => null,
    render: ({ width, height, fraction }) => {
      const st = stage(width, height);                       // design at 1179 x 2556, scaled to the phone
      const cx = st.W / 2, cy = st.y(900), r = 250 * st.k;
      const y = cy + r - 2 * r * fraction;                    // the fill line
      const body = `<clipPath id="c"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/></clipPath>`
        + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${COLORS.ahead}"/>`
        + `<rect clip-path="url(#c)" x="0" y="${f1(y)}" width="${st.W}" height="${st.H}" fill="${COLORS.done}"/>`;
      const pct = Math.floor(fraction * 100);
      return svgToPng(page(st, body + textBlock(st, `${pct} %`, `${100 - pct} % to go`), 'if 100 years were a coin'), width);
    },
  }];
}
```

Then add `coinViews` to `VIEW_MODULES` in `src/views/registry.ts`. Optionally give it a place in
`PICTURE_ORDER` there; views not listed go after the others in the default rotation.

## 3. Layout and style

`src/render/stage.ts` holds what the views share:

- **Design pixels.** Draw as if the screen were 1179 × 2556 (an iPhone at 3×). `stage(W, H)` gives
  `st.x(x)` and sizes via `st.k = W / 1179`, and `st.y(y) = y · H / 2556`, so the picture keeps its
  place between the icon rows on any phone. Nothing should assume 1179.
- **The free area** of the home screen, between the icon rows, is roughly x 300-880, y 470-1260.
  The text block sits below it.
- **Text block.** `textBlock(st, head, sub, last)`: a 92 px headline at y 1340, a 29 px sub line
  76 px below it (the gap clears descenders) and a 26 px last line at +114. EB Garamond, regular:
  the bundled fonts have no italic.
- **Caption.** `page(st, body, caption)` puts one line in the strip above the Search pill, in
  IM FELL English. The views' captions read "if 100 years were …" or "if your summers were …".
- **Colours.** Black background; done `#f2f2f2`, ahead `#3c3c3c`, sub `#8a8a8a`, last line
  `#5f5f5f`. Greyscale only.
- **Count down.** The views show what is left as much as what is gone: "318 m to go",
  "16 summers left".
- **No randomness that changes per request.** A random-looking picture uses a seeded generator,
  so the same week always gives the same image.

## 4. Data

Put data a view needs in `data/<view>/` as JSON, and the script that makes it in `scripts/data/`,
so anyone can rebuild it. Lines from GPX or OpenStreetMap are `[lon, lat]` arrays; thin them to
what the screen can show (a few hundred to ~1,500 points). Expensive static geometry (contours,
say) is better precomputed into SVG path strings than drawn on every request: the glacier map in
`scripts/data/rhone-map.ts` is an example. Credit every source and licence in the README's
"Data and credits".

Pure logic (where you are on a course, how many seasons are left) goes in `src/core/`, drawing in
`src/render/`, and the view module ties them together. `src/views/courses.ts` and
`src/core/course.ts` are a small complete example.

## 5. Test it

- Unit-test the numbers in `src/core/` at a few shares, including 0 and 1.
- Render the SVG at 0, a middle share and 1, at 1179 × 2556 and 750 × 1334, and assert there is no
  `NaN` in it (see `test/courses.test.ts`).
- `npm test` and `npm run typecheck` must pass.

## 6. Preview and the gallery

Add the id to your config's `rotation` and open `…/home.png?view=coin`. Then run
`node scripts/gallery.ts` to render it for the example person into `docs/gallery/coin.png`, and
add it to the gallery table in the README: `test/gallery.test.ts` fails until every picture
view has an image there.
