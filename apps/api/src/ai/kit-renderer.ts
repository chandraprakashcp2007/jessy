// ----------------------------------------------------------------------
// Kit artwork renderer
//
// Turns a parsed design brief into an actual sports kit illustration (jersey
// plus shorts) as a self-contained SVG. This is a deterministic vector
// renderer, not an image model: it needs no provider, no key and no network,
// so every prompt returns a costume that uses that prompt's sport cut,
// colours, pattern, team name and number.
//
// The output is returned to the browser as an SVG data URI, so the page shows
// the kit immediately and the file can be downloaded without any hotlink.
// ----------------------------------------------------------------------

export interface KitArtworkBrief {
  sport: string;
  pattern: string;
  /** primary (body), secondary (pattern), accent (trim). */
  colours: [string, string, string];
  sleeve: "short" | "long" | "sleeveless";
  collar: "crew" | "v-neck" | "polo" | "collar-less";
  teamName: string;
  playerName?: string;
  number: string;
  backView: boolean;
  /** 0-based concept index; keeps variations of one brief visibly different. */
  variant: number;
  caption: string;
}

// ----------------------------------------------------------------------
// Colour helpers
// ----------------------------------------------------------------------
function rgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value.padEnd(6, "0");
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function toHex(channels: number[]): string {
  return `#${channels.map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")}`;
}

/** amount > 0 lightens toward white, amount < 0 darkens toward black. */
function shade(hex: string, amount: number): string {
  return toHex(
    rgb(hex).map((c) => (amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)))
  );
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Ink that stays legible on top of the given fill. */
function inkOn(hex: string): string {
  return luminance(hex) > 0.58 ? "#182031" : "#FFFFFF";
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Small deterministic PRNG so a brief always renders the same artwork. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

// ----------------------------------------------------------------------
// Fabric patterns
// ----------------------------------------------------------------------
function paintPattern(
  pattern: string,
  colours: [string, string, string],
  width: number,
  height: number,
  seed: number
): { defs: string; markup: string } {
  const [primary, secondary, accent] = colours;
  const deep = shade(primary, -0.45);
  const random = mulberry32(seed);

  switch (pattern) {
    case "gradient":
      return {
        defs:
          `<linearGradient id="kitGrad" x1="0" y1="0" x2="0.4" y2="1">` +
          `<stop offset="0" stop-color="${shade(primary, 0.22)}"/>` +
          `<stop offset="0.55" stop-color="${primary}"/>` +
          `<stop offset="1" stop-color="${deep}"/>` +
          `</linearGradient>`,
        markup: `<rect x="-60" y="-60" width="${width + 120}" height="${height + 120}" fill="url(#kitGrad)"/>`,
      };

    case "pinstripe": {
      let markup = "";
      for (let x = -40; x < width + 40; x += 30) {
        markup += `<rect x="${x}" y="-40" width="7" height="${height + 80}" fill="${accent}" opacity="0.85"/>`;
      }
      return { defs: "", markup };
    }

    case "hoops": {
      let markup = "";
      for (let y = -40; y < height + 40; y += 104) {
        markup += `<rect x="-40" y="${y}" width="${width + 80}" height="52" fill="${secondary}" opacity="0.95"/>`;
        markup += `<rect x="-40" y="${y + 58}" width="${width + 80}" height="8" fill="${accent}" opacity="0.9"/>`;
      }
      return { defs: "", markup };
    }

    case "chevron": {
      let markup = "";
      for (let y = -40; y < height + 40; y += 76) {
        for (let x = -40; x < width + 80; x += 84) {
          markup += `<path d="M ${x} ${y + 40} L ${x + 42} ${y} L ${x + 84} ${y + 40}" fill="none" stroke="${accent}" stroke-width="17"/>`;
        }
      }
      return { defs: "", markup };
    }

    case "diagonal":
    case "wave": {
      let markup = `<g transform="rotate(-28 ${width / 2} ${height / 2})">`;
      for (let x = -Math.round(height); x < width + 80; x += 78) {
        markup += `<rect x="${x}" y="-${height}" width="34" height="${height * 3}" fill="${secondary}" opacity="0.9"/>`;
      }
      markup += "</g>";
      return { defs: "", markup };
    }

    case "sash":
      return {
        defs: "",
        markup:
          `<g transform="rotate(-30 ${width / 2} ${height / 2})">` +
          `<rect x="${width / 2 - 62}" y="-${height}" width="124" height="${height * 3}" fill="${accent}" opacity="0.94"/>` +
          `</g>`,
      };

    case "dots": {
      // The trim colour is a highlight, not a second body colour: dots stay in
      // the pattern colour so a white accent never turns the kit white.
      const tint = shade(secondary, -0.28);
      let markup = "";
      for (let row = 0, y = -20; y < height + 40; row++, y += 62) {
        for (let col = 0, x = -20; x < width + 40; col++, x += 62) {
          const cx = x + (row % 2 ? 31 : 0);
          markup += `<circle cx="${cx}" cy="${y}" r="12" fill="${(row + col) % 3 ? secondary : tint}"/>`;
        }
      }
      return { defs: "", markup };
    }

    case "geometric": {
      const tint = shade(secondary, -0.3);
      let markup = "";
      for (let row = 0, y = -40; y < height + 40; row++, y += 64) {
        for (let col = 0, x = -40; x < width + 40; col++, x += 64) {
          const fill = (row + col) % 3 === 0 ? tint : secondary;
          const opacity = (row + col) % 3 === 0 ? 0.9 : 0.55;
          markup +=
            (row + col) % 2
              ? `<path d="M ${x} ${y} L ${x + 64} ${y} L ${x + 32} ${y + 56} Z" fill="${fill}" opacity="${opacity}"/>`
              : `<path d="M ${x} ${y + 56} L ${x + 64} ${y + 56} L ${x + 32} ${y} Z" fill="${fill}" opacity="${opacity}"/>`;
        }
      }
      return { defs: "", markup };
    }

    case "camouflage": {
      let markup = "";
      for (let i = 0; i < 26; i++) {
        const cx = random() * (width + 120) - 60;
        const cy = random() * (height + 120) - 60;
        const rx = 40 + random() * 80;
        const ry = 28 + random() * 60;
        const fill = i % 4 === 0 ? accent : i % 2 ? secondary : shade(primary, 0.2);
        markup += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}" opacity="0.92" transform="rotate(${(random() * 90 - 45).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
      }
      return { defs: "", markup };
    }

    case "abstract": {
      let markup = "";
      for (let i = 0; i < 9; i++) {
        const cx = random() * (width + 100) - 50;
        const cy = random() * (height + 100) - 50;
        const rx = 60 + random() * 110;
        const ry = 40 + random() * 90;
        markup += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${i % 3 === 0 ? accent : secondary}" opacity="${(0.35 + random() * 0.35).toFixed(2)}"/>`;
      }
      return { defs: "", markup };
    }

    case "stripes":
    default: {
      let markup = "";
      for (let x = -40; x < width + 40; x += 66) {
        markup += `<rect x="${x}" y="-40" width="33" height="${height + 80}" fill="${secondary}" opacity="0.95"/>`;
      }
      return { defs: "", markup };
    }
  }
}

// ----------------------------------------------------------------------
// Garment geometry
// ----------------------------------------------------------------------
function jerseySilhouette(sleeve: KitArtworkBrief["sleeve"]): string {
  const neck = "L 548 150 Q 500 216 452 150 Z";
  // A jersey, not a T-shirt: sloped shoulders, short sleeves that hang down
  // from the shoulder seam instead of sticking out sideways, a tapered armhole
  // and a long body with a hem band.
  if (sleeve === "sleeveless") {
    return (
      "M 452 150 L 386 184 C 354 232 344 286 352 326 C 358 354 372 364 386 346 " +
      "C 398 412 406 450 404 494 C 402 570 396 622 392 660 " +
      "L 608 660 C 604 622 598 570 596 494 C 594 450 602 412 614 346 " +
      "C 628 364 642 354 648 326 C 656 286 646 232 614 184 " +
      "L 548 150 " +
      neck
    );
  }
  if (sleeve === "long") {
    return (
      "M 452 150 L 386 184 L 296 304 L 318 600 L 372 592 L 386 344 " +
      "C 398 414 406 452 404 496 C 402 572 396 622 392 660 " +
      "L 608 660 C 604 622 598 572 596 496 C 594 452 602 414 614 344 " +
      "L 628 592 L 682 600 L 704 304 L 614 184 " +
      "L 548 150 " +
      neck
    );
  }
  return (
    "M 452 150 L 386 184 L 306 292 L 338 350 L 386 334 " +
    "C 398 400 406 444 404 486 C 402 562 396 620 392 660 " +
    "L 608 660 C 604 620 598 562 596 486 C 594 444 602 400 614 334 " +
    "L 662 350 L 694 292 L 614 184 " +
    "L 548 150 " +
    neck
  );
}

function cuffs(sleeve: KitArtworkBrief["sleeve"], accent: string, deep: string): string {
  if (sleeve === "sleeveless") {
    return (
      `<path d="M 386 184 C 354 232 344 286 352 326 C 358 354 372 364 386 346" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>` +
      `<path d="M 614 184 C 646 232 656 286 648 326 C 642 354 628 364 614 346" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>`
    );
  }
  // Each band lies along the sleeve hem, which for a jersey is angled down and out.
  const pair =
    sleeve === "long"
      ? [
          ["318", "600", "372", "592", "371", "576", "317", "584"],
          ["682", "600", "628", "592", "629", "576", "683", "584"],
        ]
      : [
          ["338", "350", "386", "334", "384", "314", "336", "330"],
          ["662", "350", "614", "334", "616", "314", "664", "330"],
        ];
  return pair
    .map(
      ([ax, ay, bx, by, cx, cy, dx, dy]) =>
        `<path d="M ${ax} ${ay} L ${bx} ${by} L ${cx} ${cy} L ${dx} ${dy} Z" fill="${accent}"/>` +
        `<path d="M ${dx} ${dy} L ${cx} ${cy}" fill="none" stroke="${deep}" stroke-width="3" opacity="0.5"/>` +
        `<path d="M ${ax} ${ay} L ${bx} ${by}" fill="none" stroke="${deep}" stroke-width="2" opacity="0.3"/>`
    )
    .join("");
}

function collarMarkup(
  collar: KitArtworkBrief["collar"],
  secondary: string,
  accent: string,
  deep: string
): string {
  const hole = `<path d="M 452 152 Q 500 214 548 152 Z" fill="#1B2330" opacity="0.9"/>`;
  if (collar === "v-neck") {
    return (
      hole +
      `<path d="M 464 152 L 500 246 L 536 152 Z" fill="#1B2330" opacity="0.9"/>` +
      `<path d="M 450 150 L 500 252 L 550 150" fill="none" stroke="${accent}" stroke-width="13" stroke-linejoin="round"/>` +
      `<path d="M 450 150 L 500 252 L 550 150" fill="none" stroke="${deep}" stroke-width="3" opacity="0.45"/>`
    );
  }
  if (collar === "polo") {
    return (
      hole +
      `<path d="M 452 152 L 496 204 L 474 224 L 444 186 Z" fill="${secondary}" stroke="${deep}" stroke-width="3"/>` +
      `<path d="M 548 152 L 504 204 L 526 224 L 556 186 Z" fill="${secondary}" stroke="${deep}" stroke-width="3"/>` +
      `<rect x="490" y="202" width="20" height="62" rx="3" fill="${accent}" stroke="${deep}" stroke-width="2"/>` +
      `<circle cx="500" cy="224" r="4" fill="${deep}"/><circle cx="500" cy="248" r="4" fill="${deep}"/>`
    );
  }
  if (collar === "collar-less") {
    return (
      `<path d="M 452 152 Q 500 212 548 152" fill="none" stroke="${accent}" stroke-width="8"/>` +
      `<path d="M 452 152 Q 500 212 548 152 Z" fill="#1B2330" opacity="0.8"/>`
    );
  }
  return (
    hole +
    `<path d="M 452 152 Q 500 214 548 152" fill="none" stroke="${accent}" stroke-width="20" stroke-linecap="round"/>` +
    `<path d="M 452 152 Q 500 210 548 152" fill="none" stroke="${deep}" stroke-width="3" opacity="0.5"/>`
  );
}

// ----------------------------------------------------------------------
// Kit artwork
// ----------------------------------------------------------------------
export function renderKitArtwork(brief: KitArtworkBrief): string {
  const [primary, secondary, accent] = brief.colours;
  const ink = inkOn(primary);
  const deep = shade(primary, -0.5);
  const body = jerseySilhouette(brief.sleeve);
  const seed = hashSeed(`${brief.pattern}|${brief.sport}|${brief.variant}|${brief.number}|${brief.teamName}`);
  const pattern = paintPattern(brief.pattern, brief.colours, 1000, 700, seed);

  const teamText = escapeXml(brief.teamName.slice(0, 18).toUpperCase());
  const playerText = escapeXml((brief.playerName ?? "").slice(0, 16).toUpperCase());
  const numberText = escapeXml(brief.number.slice(0, 3));

  const crest = `
    <g transform="translate(408,224)">
      <path d="M 0 0 H 58 V 34 C 58 56 29 70 29 70 C 29 70 0 56 0 34 Z" fill="${accent}" stroke="${ink}" stroke-width="3"/>
      <path d="M 6 6 H 52 V 33 C 52 50 29 62 29 62 C 29 62 6 50 6 33 Z" fill="none" stroke="${deep}" stroke-width="2" opacity="0.55"/>
      <text x="29" y="42" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="700" fill="${inkOn(accent)}">SP</text>
    </g>`;

  // The number has to stay legible on the body colour, so fall back to white
  // (or near-black on a light kit) when the accent is too close to the body.
  const numberInk =
    Math.abs(luminance(accent) - luminance(primary)) < 0.3
      ? luminance(primary) > 0.55
        ? deep
        : "#FFFFFF"
      : accent;
  const baseNumberFont = brief.number.length >= 3 ? 78 : brief.number.length === 2 ? 96 : 128;
  const numberFont = brief.backView ? Math.round(baseNumberFont * 1.12) : baseNumberFont;
  // Long team names shrink instead of running over the sleeves.
  // Sized against the printable chest width (about 192 units at the name line)
  // so a long team name stays on the body instead of running over the sleeves.
  const teamFont = Math.max(
    12,
    Math.min(28, Math.round(192 / Math.max(6, teamText.length * 0.7 + Math.max(0, teamText.length - 1) * 0.12)))
  );
  const teamSpacing = Math.max(1, Math.round(teamFont * 0.12));

  const chest = brief.backView
    ? `
      ${playerText ? `<text x="500" y="266" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="40" font-weight="700" letter-spacing="4" fill="${ink}">${playerText}</text>` : ""}
      <text x="500" y="332" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${teamFont}" font-weight="700" letter-spacing="${teamSpacing}" fill="${ink}" opacity="0.92">${teamText}</text>
      <text x="500" y="566" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${numberFont}" font-weight="800" fill="${numberInk}" stroke="${deep}" stroke-width="7" paint-order="stroke">${numberText}</text>`
    : `
      ${crest}
      <text x="500" y="342" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${teamFont}" font-weight="700" letter-spacing="${teamSpacing}" fill="${ink}" stroke="${deep}" stroke-width="2" paint-order="stroke">${teamText}</text>
      <text x="500" y="522" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${numberFont}" font-weight="800" fill="${numberInk}" stroke="${deep}" stroke-width="6" paint-order="stroke">${numberText}</text>
      <text x="500" y="576" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="8" fill="${ink}" opacity="0.7">SPIZED</text>`;

  const caption = escapeXml(brief.caption.toUpperCase().slice(0, 42));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img">
  <defs>
    <linearGradient id="kitBg" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#F7F9FC"/>
      <stop offset="1" stop-color="#DFE5EF"/>
    </linearGradient>
    <linearGradient id="kitShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000000" stop-opacity="0.16"/>
      <stop offset="0.34" stop-color="#000000" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.2"/>
    </linearGradient>
    <clipPath id="kitClip"><path d="${body}"/></clipPath>
    ${pattern.defs}
  </defs>

  <rect width="1000" height="1000" fill="url(#kitBg)"/>
  <circle cx="500" cy="470" r="352" fill="#FFFFFF" opacity="0.65"/>
  <ellipse cx="500" cy="880" rx="212" ry="24" fill="#0B1220" opacity="0.09"/>

  <!-- shorts -->
  <g>
    <path d="M 374 676 H 494 L 488 844 Q 486 858 472 858 H 392 Q 378 858 376 844 Z" fill="${primary}"/>
    <path d="M 506 676 H 626 L 624 844 Q 622 858 608 858 H 528 Q 514 858 512 844 Z" fill="${primary}"/>
    <path d="M 374 676 H 388 L 386 858 H 376 L 374 810 Z" fill="${accent}" opacity="0.95"/>
    <path d="M 626 676 H 612 L 614 858 H 624 L 626 810 Z" fill="${accent}" opacity="0.95"/>
    <rect x="382" y="838" width="104" height="12" rx="3" fill="${accent}" opacity="0.95"/>
    <rect x="514" y="838" width="104" height="12" rx="3" fill="${accent}" opacity="0.95"/>
    <rect x="372" y="636" width="256" height="44" rx="4" fill="${primary}"/>
    <rect x="372" y="636" width="256" height="10" fill="${accent}"/>
    <rect x="372" y="672" width="256" height="7" fill="${deep}" opacity="0.3"/>
    <path d="M 466 654 Q 500 674 534 654" fill="none" stroke="${deep}" stroke-width="5" opacity="0.55" stroke-linecap="round"/>
    <circle cx="466" cy="654" r="5" fill="${deep}" opacity="0.7"/>
    <circle cx="534" cy="654" r="5" fill="${deep}" opacity="0.7"/>
  </g>

  <!-- jersey -->
  <g>
    <g clip-path="url(#kitClip)">
      <rect x="0" y="0" width="1000" height="700" fill="${primary}"/>
      ${pattern.markup}
      <path d="M 386 342 C 392 400 398 444 396 486 C 394 562 390 620 388 658 L 402 658 C 404 620 408 562 410 486 C 412 444 408 400 400 342 Z" fill="${accent}" opacity="0.9"/>
      <path d="M 614 342 C 608 400 602 444 604 486 C 606 562 610 620 612 658 L 598 658 C 596 620 592 562 590 486 C 588 444 592 400 600 342 Z" fill="${accent}" opacity="0.9"/>
      <path d="M 452 156 C 424 204 400 264 388 332" fill="none" stroke="${deep}" stroke-width="3" opacity="0.32"/>
      <path d="M 548 156 C 576 204 600 264 612 332" fill="none" stroke="${deep}" stroke-width="3" opacity="0.32"/>
      <path d="M 392 646 L 608 646 L 608 660 L 392 660 Z" fill="${accent}"/>
      <rect x="0" y="0" width="1000" height="700" fill="url(#kitShade)"/>
    </g>
    <g clip-path="url(#kitClip)">${cuffs(brief.sleeve, accent, deep)}</g>
    ${collarMarkup(brief.collar, secondary, accent, deep)}
    ${chest}
  </g>

  <text x="500" y="944" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" letter-spacing="7" fill="#7C8798">${caption}</text>
</svg>`;
}

// ----------------------------------------------------------------------
// Fabric swatch (pattern library)
// ----------------------------------------------------------------------
export function renderPatternSwatch(input: { pattern: string; colours: string[]; seed: number }): string {
  const colours: [string, string, string] = [
    input.colours[0] ?? "#101B2D",
    input.colours[1] ?? "#C8F000",
    input.colours[2] ?? "#FFFFFF",
  ];
  const paint = paintPattern(input.pattern, colours, 512, 512, input.seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img">
  <defs>
    ${paint.defs}
    <linearGradient id="swatchShade" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.22"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="${colours[0]}"/>
  ${paint.markup}
  <rect width="512" height="512" fill="url(#swatchShade)"/>
</svg>`;
}

/** Inline data URI so an <img> or download works with no external host. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}
