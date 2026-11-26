import type { ReactNode } from 'react';
import { cn } from '../design-system/cn';
import { Marks } from './Marks';
import { spec, within } from './looks';

/**
 * The Social Media & Campaigns slides for the use cases' display, one piece of work to a slide
 * (listed with their captions in UseCases.tsx).
 * They come from four campaigns Danny sent as references (realmscraft's posts, a set of posters, a
 * conference's title slide, a poster in a collage): their layouts and type rebuilt with our copy,
 * written for businesses outside design (Danny, 18 Nov 2026), so the work reads as what anyone
 * makes with Dottra: a coffee roaster's posts, a bank's posters, an energy summit's title card
 * and a concert poster (from the collage reference's poster). The names are made up.
 * and every picture in them (illustrations, photographs, type art) replaced with a Dottra pattern
 * (Danny, 18 Nov 2026: "it doesn't have to be the same"), each a plain Dottra design (a mark, a
 * field, a motion and a ramp of colours) in the campaign's colours. The posts and posters that
 * stood in grids are spread out, one to a slide.
 *
 * Each slide is the work on a plain ground (Danny, 18 Nov 2026), the posts at Instagram's
 * portrait size, 1080 × 1350. Slides are 5:6 and containers (UseCases.tsx), so a post inset
 * 10cqw on every side is exactly 4:5, with the same margin all round. Each post, poster and slide is its own container, sized in its own width (cqw),
 * so it keeps its proportions at any size; every pattern is drawn live at the size it's shown.
 */

/**
 * A stock photograph as the design's main picture, in two of the design's own colours (Danny, 18
 * Nov 2026: the images "need to be a major part of the poster"). Laid out after the photo posts
 * in Danny's realmscraft reference, which run the photograph full bleed in the brand's colour
 * with the type over it: here a duotone, the photo greyed and screened over the dark colour, then
 * multiplied by the light one, so its shadows go to the dark and its highlights to the light.
 * Where it meets a solid colour, a Dottra pattern dissolves it into that colour (see the
 * *_DISSOLVE looks), the way print halftones a photo into a flat.
 *
 * The files are in public/landing/photos, 1080px wide, all from Unsplash under the Unsplash
 * License (free to use, no credit required):
 * - barista.jpg: "Person making coffee", Nathan Dumlao (unsplash.com/photos/FHH0GARugiE)
 * - roasting.jpg: "Coffee beans roasting in a machine", Gaia&Co (unsplash.com/photos/or4ro41O0d0)
 * - violins.jpg: "Violins rest on chairs on a stage", Nathan Trenchuk (unsplash.com/photos/uHnVLovaV30)
 * - bakery.jpg: "A store with a person sitting at a table", Frank Ching (unsplash.com/photos/01ANnEBlimU)
 * Loaded up front at low priority, so none pops in as the marquee carries it into view.
 */
function Duotone({ src, ground, tint, crop, className }: { src: string; ground: string; tint: string; crop: string; className: string }) {
  return (
    <div className={cn("absolute isolate overflow-hidden", ground, className)}>
      <img src={`/landing/photos/${src}`} alt="" fetchPriority="low" decoding="async" draggable={false} className={cn("absolute inset-0 w-full h-full object-cover grayscale contrast-[1.15] mix-blend-screen", crop)} />
      <div className={cn("absolute inset-0 mix-blend-multiply", tint)} />
    </div>
  );
}

// ── The ground the work sits on ──────────────────────────────────────────────

/** Work on the display's ground: no ground of its own, so the display's dark ground and its faint
 *  pattern (UseCases.tsx) show around it as the row passes over them */
function Stage({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0">{children}</div>;
}

/** A design's shadow on the dark ground; no stroke around it (Danny, 18 Nov 2026) */
const SHADOW = "shadow-[0_12px_32px_rgb(0_0_0/0.4)]";
const CENTRE = "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2";

// ── Posts ────────────────────────────────────────────────────────────────────

/** A post's grid: 1080 × 1350, four across to five down */
const POST_COLS = 16;
const POST_ROWS = 20;

/* Each post has its own pair of colours from the page's palette (editorDemo.ts), so the feed
   isn't all orange (Danny, 18 Nov 2026) */
/** The photo posts' dissolves: marks in the post's colour over the foot of its photograph, from
 *  nothing to overlapping, so the photo breaks up into the flat colour. Dots for the hiring post,
 *  its lilac taking over toward the foot; diamonds for the roasting post, its green block
 *  breaking up down into the photo. */
const HIRE_DISSOLVE = spec({ rows: 9, cols: 21, mark: 'dot', sizes: [0, 1.45], field: 'directional-row', motion: 'wave', amplitude: 0.15, background: '#D8C7FF', marks: ['#D8C7FF', '#D8C7FF'] });
const ROAST_DISSOLVE = spec({ rows: 8, cols: 20, mark: 'diamond', sizes: [0, 2.2], field: 'directional-row', invert: true, motion: 'wave', amplitude: 0.15, background: '#1E4D14', marks: ['#1E4D14', '#1E4D14'] });
/** Stepped diamonds lighting up from blue to mint, on cobalt, for the cupping night. They grow
 *  from low down, so up under the headline and date they're small and close to the cobalt
 *  (Danny, 18 Nov 2026: no strong pattern at the top) */
const FACETS = spec({ rows: POST_ROWS, cols: POST_COLS, mark: 'diamond', sizes: [0, 1.1], quantize: 4, field: 'distance-chebyshev', origin: { x: 0.66, y: 0.72 }, invert: true, motion: 'ripple', background: '#1F4E8C', marks: ['#2A5C9E', '#2F8CF0', '#3FD2F2', '#7FF5B0'] });
/** Lines thickening toward the foot, lavender to white on magenta */
const LINES = spec({ rows: POST_ROWS, cols: POST_COLS, mark: 'long-dash', sizes: [0, 1.05], thickness: 4.5, field: 'directional-row', motion: 'wave', amplitude: 0.5, background: '#F03AA5', marks: ['#D9D0FF', '#FFFFFF'] });
/** Dots in even rows growing toward the foot, lavender to white on violet, under the type-only
 *  post's copy: a clean halftone, nothing turned (Danny, 18 Nov 2026: cleaner) */
const ROWS = spec({ rows: 10, cols: 25, mark: 'dot', sizes: [0.15, 0.85], field: 'directional-row', motion: 'wave', amplitude: 0.2, background: '#7264FF', marks: ['#9C94FF', '#FFFFFF'] });
/** Brush strokes turned by the flow, in light blues on ice (light enough for the navy line of
 *  type over them), where the open day had its photograph */
const STROKES = spec({ rows: POST_ROWS, cols: POST_COLS, mark: 'tapered-bar', sizes: [0.6, 1.1], thickness: 3, field: 'flow-noise', flowScale: 1.6, motion: 'wave', amplitude: 0.4, background: '#BFE3FF', marks: ['#E3F2FF', '#7FC0FF'] });

/** The posts' type, in the post's own width */
const HEADLINE = "absolute left-[4.6cqw] top-[4.3cqw] right-[4cqw] text-[9.4cqw] leading-[1] tracking-[-0.01em] whitespace-pre-line";

/** A post at Instagram's portrait size, 1080 × 1350 (4:5): its colour, its picture and headline,
 *  and the roaster's tag and year at its foot */
function Post({ colour, dark = false, children }: { colour: string; dark?: boolean; children: ReactNode }) {
  return (
    <div className={cn("@container absolute inset-[10cqw] overflow-hidden rounded-[4px]", SHADOW, colour, dark ? "text-[#141414]" : "text-white")}>
      {children}
      <span className="absolute left-[4.6cqw] bottom-[4cqw] text-[3.1cqw] leading-none">#haldencoffee</span>
      <span className="absolute right-[4.6cqw] bottom-[4cqw] text-[3.1cqw] leading-none">©2026</span>
    </div>
  );
}

/** The roaster's post: its headline on a block of green, and the roasting drum, in green and
 *  lime, filling the rest, the block breaking up into it in diamonds */
export const PostStudio = () => (
  <Stage>
    <Post colour="bg-[#1E4D14]">
      <Duotone src="roasting.jpg" ground="bg-[#163A0F]" tint="bg-[#C8F169]" crop="object-[50%_62%]" className="inset-x-0 top-[30%] bottom-0" />
      <Marks look={ROAST_DISSOLVE} over className="inset-x-0 top-[30%] h-[32%]" />
      <div className="absolute inset-x-0 bottom-0 h-[22%] bg-linear-to-t from-[#1E4D14]/85 to-transparent" />
      <p className={HEADLINE}>{"Roasted in small\nbatches, poured\nby hand"}</p>
    </Post>
  </Stage>
);
/** The hiring post: the barista full bleed, in plum and lilac, the headline over its top, and the
 *  photo dissolving into lilac dots toward the foot */
export const PostHiring = () => (
  <Stage>
    <Post colour="bg-[#D8C7FF]" dark>
      <Duotone src="barista.jpg" ground="bg-[#482659]" tint="bg-[#D8C7FF]" crop="object-[60%_30%]" className="inset-0" />
      <div className="absolute inset-x-0 top-0 h-[45%] bg-linear-to-b from-[#482659]/85 to-transparent" />
      <Marks look={HIRE_DISSOLVE} over className="inset-x-0 top-[58%] h-[34%]" />
      <div className="absolute inset-x-0 bottom-0 h-[8.5%] bg-[#D8C7FF]" />
      <p className={cn(HEADLINE, "text-white")}>{"We're hiring a\nhead barista for\nour new café"}</p>
    </Post>
  </Stage>
);
export const PostEvent = () => (
  <Stage>
    <Post colour="bg-[#1F4E8C]">
      <Marks look={FACETS} />
      <p className={HEADLINE}>{"Cupping night for\ncurious drinkers"}</p>
      <p className="absolute left-[4.6cqw] top-[31.8cqw] text-[9.4cqw] leading-[1] tracking-[-0.01em] whitespace-pre-line">{"14 June\n19:00"}</p>
    </Post>
  </Stage>
);
/** The reference's longest post, its copy over a band of pattern; violet, not orange (Danny,
 *  18 Nov 2026: a pattern on it, and another colour) */
export const PostNote = () => (
  <Stage>
    <Post colour="bg-[#7264FF]">
      <Marks look={ROWS} className="inset-x-0 top-[58%] h-[32%]" />
      <p className={HEADLINE}>Good coffee is never rushed. It starts as a seed, then a cherry, then a cup worth the wait</p>
    </Post>
  </Stage>
);
export const PostTeam = () => (
  <Stage>
    <Post colour="bg-[#F03AA5]">
      <Marks look={LINES} />
      <p className={HEADLINE}>{"Twelve farms\nin every\nmorning cup"}</p>
    </Post>
  </Stage>
);
/** The open day: a picture with a line across it, and the details on a band at its foot */
export const PostOpenDay = () => (
  <Stage>
    <Post colour="bg-[#BFE3FF]">
      <Marks look={STROKES} />
      <p className="absolute inset-x-0 top-[30%] text-center text-[3.6cqw] leading-none font-medium text-[#0B2A6B]">Open roastery day 51.45°, 2.58°</p>
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-[#0B2A6B]">
        <dl className="absolute left-[4.6cqw] right-[4.6cqw] top-[4.3cqw] flex justify-between text-[3.6cqw] leading-[1.2]">
          <div><dt>Date</dt><dd>12.03 – 24.03</dd></div>
          <div><dt>Time</dt><dd>08:00 – 16:00</dd></div>
          <div className="text-right"><dt>Entry</dt><dd>Free</dd></div>
        </dl>
      </div>
    </Post>
  </Stage>
);

// ── Posters ──────────────────────────────────────────────────────────────────

const LEMON = '#F4EE24';

/** Squares sweeping in from the left, black thinning into the yellow, the payments poster's
 *  picture */
const SWEEP = spec({ rows: 10, cols: 20, mark: 'pixel', sizes: [0.2, 0.85], quantize: 5, field: 'distance-euclidean', origin: { x: 0, y: 0.5 }, invert: true, motion: 'sweep', amplitude: 0.3, background: LEMON, marks: ['#D9D21A', '#141414'] });
/** The shop photograph pixelating into the poster's black, square by square, toward its foot */
const BANK_DISSOLVE = spec({ rows: 6, cols: 28, mark: 'pixel', sizes: [0, 1.05], field: 'directional-row', motion: 'wave', amplitude: 0.15, background: '#0E0E0E', marks: ['#0E0E0E', '#0E0E0E'] });
/** A poster as tall as a post, centred, so its top and bottom margins match the posts' */
const POSTER = cn("@container h-[calc(100%-20cqw)] aspect-[3/4] overflow-hidden rounded-[2px]", CENTRE, SHADOW);

/** The bank's payments poster, the first of its pair: its name, a headline that fills the top,
 *  the picture, and the facts in a row at its foot (Danny, 18 Nov 2026: a real poster, not a
 *  texture with a line on it) */
export const PosterLemon = () => (
  <Stage>
    <div className={cn(POSTER, "bg-[#F4EE24] text-[#141414]")}>
      <p className="absolute left-[7.4cqw] top-[6.4cqw] font-ds-display text-[4.6cqw] leading-none font-medium">Fernbank</p>
      <p className="absolute right-[7.4cqw] top-[6.4cqw] text-[3.2cqw] leading-none">Payments</p>
      <p className="absolute left-[7.4cqw] top-[16cqw] font-ds-display text-[12cqw] leading-[1] tracking-[-0.02em] whitespace-pre-line">{"Paid in\nseconds,\nnot days."}</p>
      <Marks look={SWEEP} className="inset-x-0 top-[58cqw] h-[50cqw]" />
      <dl className="absolute left-[7.4cqw] right-[7.4cqw] top-[114cqw] pt-[3cqw] border-t border-[#141414]/25 flex justify-between text-[3.6cqw] leading-[1.2]">
        <div><dt className="opacity-60">Settles in</dt><dd>3 seconds</dd></div>
        <div><dt className="opacity-60">Fee</dt><dd>0.9% a tap</dd></div>
        <div className="text-right"><dt className="opacity-60">Works with</dt><dd>Every card</dd></div>
      </dl>
    </div>
  </Stage>
);

/** The bank's business poster: the shop photograph across its top in black and white, its name
 *  over it, the photo pixelating into the poster's black, the headline, and the details on a
 *  white band at its foot */
export const PosterGrey = () => (
  <Stage>
    <div className={cn(POSTER, "bg-[#0E0E0E] text-white")}>
      <Duotone src="bakery.jpg" ground="bg-[#0E0E0E]" tint="bg-white" crop="object-[55%_50%]" className="inset-x-0 top-0 h-[64%]" />
      <div className="absolute inset-x-0 top-0 h-[22%] bg-linear-to-b from-[#0E0E0E]/75 to-transparent" />
      <Marks look={BANK_DISSOLVE} over className="inset-x-0 top-[48%] h-[16%]" />
      <p className="absolute left-[7.4cqw] top-[6.4cqw] font-ds-display text-[4.6cqw] leading-none font-medium">Fernbank</p>
      <p className="absolute right-[7.4cqw] top-[6.4cqw] text-[3.2cqw] leading-none">Business</p>
      <p className="absolute left-[7.4cqw] top-[87cqw] font-ds-display text-[8cqw] leading-[1.05] tracking-[-0.01em] whitespace-pre-line">{"Simple banking\nfor small shops"}</p>
      <div className="absolute inset-x-0 bottom-0 h-[21%] bg-white text-[#0E0E0E]">
        <dl className="absolute left-[7.4cqw] right-[7.4cqw] top-[5cqw] flex justify-between text-[3.6cqw] leading-[1.2]">
          <div><dt className="opacity-55">Monthly fee</dt><dd>£0</dd></div>
          <div><dt className="opacity-55">Payouts</dt><dd>Same day</dd></div>
          <div className="text-right"><dt className="opacity-55">Card reader</dt><dd>Free</dd></div>
        </dl>
        <p className="absolute left-[7.4cqw] bottom-[5cqw] text-[3.2cqw] leading-none">Open an account in ten minutes →</p>
      </div>
    </div>
  </Stage>
);

// ── The talk's slide ─────────────────────────────────────────────────────────

/** Squares in stepped arcs out of the lower right corner, shrinking away from it, cut to a
 *  quarter circle so they stop short of the title and the summit's name */
const ARCS = spec({ rows: 40, cols: 32, mask: within(32, 40, 21), mark: 'pixel', sizes: [0, 0.95], quantize: 6, field: 'distance-euclidean', origin: { x: 1, y: 1 }, invert: true, motion: 'ripple', amplitude: 0.3, background: '#5B2A12', marks: ['#F6C2EA', '#F6C2EA'] });

/** An energy summit's title card, turned portrait (Danny, 18 Nov 2026) at the posts' 1080 × 1350 */
export const TalkSlide = () => (
  <Stage>
    <div className={cn("@container absolute inset-[10cqw] overflow-hidden rounded-[4px] bg-[#5B2A12] text-[#F6C2EA]", SHADOW)}>
      <Marks look={ARCS} />
      <p className="absolute left-[5.5cqw] top-[6cqw] text-[3.4cqw] leading-none">Up next at 11:30 AM</p>
      <p className="absolute left-[5.5cqw] top-[14cqw] font-serif text-[12cqw] leading-[1.02] tracking-[-0.015em] whitespace-pre-line">{"Storing\nSunlight for\nthe Night"}</p>
      <p className="absolute left-[5.5cqw] bottom-[6cqw] font-mono text-[3.2cqw] leading-[1.15] tracking-[0.04em] whitespace-pre-line">{"GRID\nSUMMIT"}</p>
    </div>
  </Stage>
);

// ── The concert poster ───────────────────────────────────────────────────────

/** The venue, drawn in marks: an open-air amphitheatre's tiers of seats curving up from the
 *  stage at the foot (the hole in the middle), larger toward the stage, stepped into rows, and
 *  rippling out from it like the sound (Danny, 18 Nov 2026: "make the pattern look like the
 *  venue") */
const TIERS = spec({ rows: 12, cols: 30, mask: (r, c) => within(15, 12, 11.5)(r, c) && !within(15, 12, 2.8)(r, c), mark: 'pixel', sizes: [0.45, 0.9], quantize: 6, field: 'distance-euclidean', origin: { x: 0.5, y: 1 }, invert: true, motion: 'ripple', amplitude: 0.3, background: '#482659', marks: ['#7A4F8C', '#D9D0FF', '#FFFFFF'] });

/** The concert photograph dissolving into the poster's plum in dots */
const CONCERT_DISSOLVE = spec({ rows: 6, cols: 28, mark: 'dot', sizes: [0, 1.45], field: 'directional-row', motion: 'wave', amplitude: 0.15, background: '#482659', marks: ['#482659', '#482659'] });

/** An open-air concert's poster, on deep plum (it was the collage reference's poster, made an
 *  event by Danny, 18 Nov 2026): the stage photograph across its top in plum and lavender, the
 *  quartet, "Live" and the headline over it, the photo dissolving into the plum, a line on the
 *  evening, the details in a row, and the amphitheatre filling the foot. Sized in its own
 *  width (cqw). */
export const PosterConcert = () => (
  <Stage>
    <div className={cn(POSTER, "bg-[#482659] text-white")}>
      <Duotone src="violins.jpg" ground="bg-[#2A1235]" tint="bg-[#D9D0FF]" crop="object-[45%_45%]" className="inset-x-0 top-0 h-[54%]" />
      <div className="absolute inset-x-0 top-0 h-[45%] bg-linear-to-b from-[#482659]/85 to-transparent" />
      <Marks look={CONCERT_DISSOLVE} over className="inset-x-0 top-[38%] h-[16%]" />
      <p className="absolute left-[7.4cqw] top-[6.4cqw] font-ds-display text-[4.6cqw] leading-none font-medium">Kestrel Quartet</p>
      <p className="absolute right-[7.4cqw] top-[6.4cqw] text-[3.2cqw] leading-none">Live</p>
      <p className="absolute left-[7.4cqw] top-[14cqw] text-[11cqw] leading-[1] tracking-[-0.035em] font-medium whitespace-pre-line">{"Strings\nunder the\nstars"}</p>
      <p className="absolute left-[7.4cqw] top-[74cqw] w-[70cqw] text-[2.9cqw] leading-[1.4] text-white/75">
        An evening of Vivaldi and Pärt in the open-air amphitheatre, as the sun goes down.
      </p>
      <dl className="absolute left-[7.4cqw] right-[7.4cqw] top-[84cqw] flex justify-between text-[3.4cqw] leading-[1.2]">
        <div><dt className="text-white/55">Date</dt><dd>21 June</dd></div>
        <div><dt className="text-white/55">Doors</dt><dd>19:30</dd></div>
        <div className="text-right"><dt className="text-white/55">Tickets</dt><dd>From £18</dd></div>
      </dl>
      <Marks look={TIERS} className="inset-x-0 bottom-0 h-[40cqw]" />
    </div>
  </Stage>
);
