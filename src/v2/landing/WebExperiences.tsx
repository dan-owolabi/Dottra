import type { ReactNode } from 'react';
import { Globe, Mail, MessageCircle, Phone } from 'lucide-react';
import { cn } from '../design-system/cn';
import { Marks } from './Marks';
import { hash, spec } from './looks';

/**
 * The Web & Digital Experiences slides for the use cases' display: web pages, each in a browser
 * window, rebuilt from the references Danny sent (18 Nov 2026) with their layouts and type, our
 * copy for made-up businesses outside design, and every graphic made of Dottra marks from the
 * editor's picker:
 * - five hero sections: a freight company's skyline drawn in lines, an insurer's rows of
 *   vertical rules, a booking service's band of slats, a solar company's tilted rings between a
 *   split headline, a farm-data company's contoured field
 * - a travel company's footer over a landscape in tiny squares
 * - a bank's sign-in, split between its form and a field of slats in a soft gradient
 * - a farm-data company's sign-up, its card over a field of strokes
 *
 * Each window is 16:10 and a container: everything in it is sized in the window's width (cqw), so
 * the page keeps its proportions at any size. Its page area is 58.1cqw tall under a 4.4cqw bar.
 */

const SHADOW = "shadow-[0_12px_32px_rgb(0_0_0/0.4)]";

/** A browser window centred on the display's ground: its toolbar, then the page */
function Browser({ url, page, children }: { url: string; page: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0">
      <div className={cn("@container absolute left-[6%] right-[6%] top-1/2 -translate-y-1/2 aspect-[16/10] overflow-hidden rounded-[1cqw] flex flex-col", SHADOW)}>
        <div className="relative shrink-0 h-[4.4cqw] flex items-center gap-[0.7cqw] px-[1.6cqw] bg-[#E8E8E6] border-b border-black/5">
          <span className="w-[1cqw] h-[1cqw] rounded-full bg-[#FF5F57]" />
          <span className="w-[1cqw] h-[1cqw] rounded-full bg-[#FEBC2E]" />
          <span className="w-[1cqw] h-[1cqw] rounded-full bg-[#28C840]" />
          <span className="absolute left-1/2 -translate-x-1/2 h-[2.6cqw] w-[34cqw] rounded-[0.7cqw] bg-white/80 flex items-center justify-center text-[1.15cqw] text-[#555]">{url}</span>
        </div>
        <div className={cn("relative flex-1 overflow-hidden", page)}>{children}</div>
      </div>
    </div>
  );
}

const MONO_BUTTON = "h-[3.2cqw] px-[1.6cqw] flex items-center font-mono text-[1cqw] tracking-[0.06em]";

// ── Hero: freight ────────────────────────────────────────────────────────────

/** The port's skyline, across the page: [from, to, height], each a fraction, lower in the middle */
const SKYLINE: [number, number, number][] = [
  [0, 0.11, 0.84], [0.11, 0.19, 0.67], [0.19, 0.27, 0.78], [0.27, 0.34, 0.56], [0.34, 0.41, 0.45],
  [0.41, 0.48, 0.34], [0.48, 0.55, 0.17], [0.55, 0.61, 0.23], [0.61, 0.67, 0.4], [0.67, 0.75, 0.56],
  [0.75, 0.83, 0.73], [0.83, 0.91, 0.62], [0.91, 1, 0.84],
];
/** Inside the skyline, with rows of windows left out of each building */
const skyline = (rows: number, cols: number) => (r: number, c: number) => {
  const u = (c + 0.5) / cols;
  const seg = SKYLINE.find(([a, b]) => u >= a && u < b);
  if (!seg) return false;
  const top = Math.round(rows * (1 - seg[2]));
  if (r < top) return false;
  const from = Math.ceil(seg[0] * cols);
  const to = Math.floor(seg[1] * cols);
  const window = r > top + 1 && (r - top) % 3 === 0 && c > from && c < to - 1 && (c - from) % 2 === 1;
  return !window;
};
/** The skyline in periwinkle lines, thick and thin with the noise, as the reference's */
const CARGO = spec({ rows: 22, cols: 78, mask: skyline(22, 78), mark: 'long-dash', sizes: [1, 1], thickness: 3.4, quantize: 3, field: 'turbulence-noise', motion: 'wave', amplitude: 0.1, background: '#F3F2EF', marks: ['#6E6CF2', '#6E6CF2'] });

export const WebFreight = () => (
  <Browser url="harbourline.com" page="bg-[#F3F2EF] text-[#141414]">
    <div className="absolute inset-x-[3cqw] top-[2.2cqw] flex items-center justify-between font-mono text-[1.05cqw] tracking-[0.06em] text-[#3A3A3A]">
      <span className="font-semibold text-[#141414]">HARBOURLINE</span>
      <span className="flex gap-[2.2cqw]"><span>PLATFORM</span><span>SOLUTIONS</span><span>TRACKING</span><span>PORTS</span><span>PRICING</span></span>
      <span className="h-[3cqw] px-[1.4cqw] flex items-center bg-[#141414] text-white">LOG IN</span>
    </div>
    <p className="absolute inset-x-0 top-[9.6cqw] text-center font-serif text-[4.6cqw] leading-[1.08] whitespace-pre-line">{"Ship freight with\nnothing left to guess."}</p>
    <p className="absolute left-1/2 -translate-x-1/2 top-[21.4cqw] w-[42cqw] text-center text-[1.2cqw] leading-[1.45] text-[#666]">
      A shipping platform that tracks every container, books every berth and keeps each crate on time, from the first port to the last mile.
    </p>
    <div className="absolute inset-x-0 top-[27cqw] flex justify-center gap-[1cqw]">
      <span className={cn(MONO_BUTTON, "bg-[#141414] text-white")}>BOOK A DEMO</span>
      <span className={cn(MONO_BUTTON, "border border-[#BDBDBD]")}>SEE HOW IT WORKS</span>
    </div>
    <Marks look={CARGO} over className="inset-x-0 bottom-0 h-[28cqw]" />
  </Browser>
);

// ── Hero: insurance claims ───────────────────────────────────────────────────

/** Two rows of vertical rules, thick and thin with the noise, a few in violet */
const RULES = spec({ rows: 13, cols: 46, mask: (r) => r !== 6, mark: 'long-dash', rotation: 90, sizes: [1, 1], thickness: 3.4, quantize: 4, field: 'turbulence-noise', motion: 'wave', amplitude: 0.1, background: '#ECE9E4', marks: ['#1E1C1A', '#1E1C1A', '#1E1C1A', '#8B6CF0'] });

export const WebClaims = () => (
  <Browser url="claimwise.co" page="bg-[#ECE9E4] text-[#1E1C1A]">
    <p className="absolute inset-x-0 top-[1.1cqw] text-center text-[1cqw] underline underline-offset-[0.3cqw]">Voted the most trusted claims platform of 2026</p>
    <div className="absolute left-1/2 -translate-x-1/2 top-[3.4cqw] h-[3.6cqw] px-[1.4cqw] rounded-[0.6cqw] bg-[#1E1C1A] flex items-center gap-[2.2cqw] text-white text-[1.05cqw] whitespace-nowrap">
      <span className="font-semibold">◇ Claimwise</span>
      <span>Product</span><span>Security</span><span>Customers</span><span>Company</span><span>Resources</span>
      <span className="h-[2.4cqw] px-[1cqw] flex items-center rounded-[0.4cqw] bg-white text-[#1E1C1A]">Book a demo</span>
    </div>
    <p className="absolute inset-x-0 top-[10.2cqw] text-center font-serif text-[6cqw] leading-[1] tracking-[-0.01em] whitespace-pre-line">{"Clear answers for\nevery insurance claim."}</p>
    <p className="absolute left-1/2 -translate-x-1/2 top-[24cqw] w-[44cqw] text-center text-[1.15cqw] leading-[1.45] text-[#3A3835]">
      Claimwise reads every policy, photo and report in a claim, finds what matters and drafts the decision, so adjusters close cases in hours, not weeks.
    </p>
    <Marks look={RULES} over className="inset-x-[5cqw] top-[33cqw] bottom-0" />
  </Browser>
);

// ── Hero: restaurant bookings ────────────────────────────────────────────────

/** A band of tall slats, some left out, in brown, olive and two pales */
const SLATS = spec({ rows: 11, cols: 46, mask: (r, c) => hash(r, c, 7) > 0.48, mark: 'pixel', shape: { width: 0.5, height: 1 }, sizes: [1, 1], quantize: 5, field: 'turbulence-noise', motion: 'pulse', amplitude: 0.12, background: '#FFFFFF', marks: ['#E2D5CF', '#5C2A12', '#5C2A12', '#5B5E16', '#D3E2D2'] });

export const WebBookings = () => (
  <Browser url="tablekeeper.app" page="bg-white text-[#141414]">
    <div className="absolute inset-x-[4cqw] top-[2.2cqw] flex items-center justify-between text-[1.15cqw]">
      <span className="text-[1.6cqw] font-medium tracking-[-0.02em]">✳ tablekeeper</span>
      <span className="flex gap-[2.4cqw] text-[#333]"><span>Features</span><span>Product</span><span>Pricing</span><span>About</span><span>Contact</span></span>
      <span className="h-[3cqw] px-[1.4cqw] flex items-center rounded-full bg-[#F1F1F1]">Book a table</span>
    </div>
    <Marks look={SLATS} over className="inset-x-[4cqw] top-[9cqw] h-[22cqw]" />
    <p className="absolute left-[4cqw] top-[35cqw] font-serif text-[4.6cqw] leading-[1.04] tracking-[-0.01em] whitespace-pre-line">{"A host that answers\nevery booking call"}</p>
    <p className="absolute left-[66cqw] top-[35.6cqw] w-[28cqw] text-[1.15cqw] leading-[1.45] text-[#333]">
      Tablekeeper picks up every call, books the table and texts the guest, so your team stays on the floor.
    </p>
    <div className="absolute left-[66cqw] top-[43cqw] flex gap-[0.8cqw] text-[1.1cqw]">
      <span className="h-[3.2cqw] px-[1.5cqw] flex items-center rounded-full bg-[#141414] text-white">✳ Start free</span>
      <span className="h-[3.2cqw] px-[1.5cqw] flex items-center rounded-full bg-[#F1F1F1]">See a demo</span>
    </div>
    <div className="absolute inset-x-0 bottom-0 h-[6.5cqw] border-t border-black/10 flex items-center justify-around text-[1.5cqw] text-[#A3A3A3]">
      <span className="font-serif italic">Olive &amp; Ash</span><span className="font-semibold tracking-[-0.03em]">PIER NINE</span><span>saltroom</span><span className="font-serif">Brasa</span><span className="font-mono">Nº 12</span><span className="font-semibold">Hearth</span>
    </div>
  </Browser>
);

// ── Hero: solar ──────────────────────────────────────────────────────────────

/** Inside a ring between two ellipses about (cx, cy), turned by `deg` */
const inRing = (u: number, v: number, cx: number, cy: number, deg: number, outer: [number, number], inner: [number, number]) => {
  const a = (deg * Math.PI) / 180;
  const x = (u - cx) * Math.cos(a) + (v - cy) * Math.sin(a);
  const y = -(u - cx) * Math.sin(a) + (v - cy) * Math.cos(a);
  const o = (x * x) / (outer[0] * outer[0]) + (y * y) / (outer[1] * outer[1]);
  const i = (x * x) / (inner[0] * inner[0]) + (y * y) / (inner[1] * inner[1]);
  return o <= 1 && i > 1;
};
/** Two tilted rings, one inside the other, thinning out to the right */
const rings = (r: number, c: number) => {
  const inside = inRing(c, r, 30, 15, -18, [28, 10], [22, 7.2]) || inRing(c, r, 30, 15, -18, [17, 6], [12.5, 4.2]);
  return inside && hash(r, c, 5) > (c > 36 ? 0.55 : 0.2);
};
const RINGS = spec({ rows: 30, cols: 60, mask: rings, mark: 'cross', sizes: [0.4, 0.85], thickness: 1.3, field: 'turbulence-noise', motion: 'wave', amplitude: 0.2, background: '#F7F7F6', marks: ['#1C1C1C', '#1C1C1C'] });

export const WebSolar = () => (
  <Browser url="brightfield.energy" page="bg-[#F7F7F6] text-[#141414]">
    <div className="absolute inset-x-[4cqw] top-[2cqw] flex items-center justify-between text-[1.05cqw]">
      <span className="text-[1.5cqw] font-semibold tracking-[-0.02em]">▤ brightfield</span>
      <span className="flex gap-[2.2cqw] text-[#333]"><span>Products</span><span>Customers</span><span>Resources</span><span>Company</span><span>Pricing</span></span>
      <span className="flex gap-[0.6cqw] font-mono text-[0.95cqw]">
        <span className="h-[2.8cqw] px-[1.2cqw] flex items-center rounded-full border border-[#CFCFCF]">LOG IN</span>
        <span className="h-[2.8cqw] px-[1.2cqw] flex items-center rounded-full border border-[#CFCFCF]">GET A QUOTE</span>
      </span>
    </div>
    <p className="absolute left-[5.5cqw] top-[7.4cqw] font-serif text-[6.4cqw] leading-none tracking-[-0.02em]">Power every home</p>
    <Marks look={RINGS} over className="left-[16cqw] top-[13cqw] w-[60cqw] h-[30cqw]" />
    <p className="absolute right-[5.5cqw] top-[37cqw] font-serif text-[6.4cqw] leading-none tracking-[-0.02em]">with the sun.</p>
    <p className="absolute left-[5.5cqw] top-[48cqw] w-[34cqw] text-[1.15cqw] leading-[1.45] text-[#8A8A8A]">
      <span className="text-[#141414]">Solar panels, a home battery and a smart meter.</span> Fitted in a day and run from one app.
    </p>
    <div className="absolute right-[5.5cqw] top-[49cqw] flex gap-[0.8cqw] font-mono text-[1cqw]">
      <span className="h-[3.4cqw] px-[1.6cqw] flex items-center rounded-full border border-[#141414]">START SAVING</span>
      <span className="h-[3.4cqw] px-[1.6cqw] flex items-center rounded-full bg-[#2A2A2A] text-white">GET A QUOTE</span>
    </div>
  </Browser>
);

// ── Hero: farm data ──────────────────────────────────────────────────────────

/** A field of tiny dashes in grey, cut by white contours where the noise steps */
const CONTOURS = spec({ rows: 19, cols: 92, mark: 'dash', sizes: [0.9, 0.9], thickness: 1.4, quantize: 8, field: 'turbulence-noise', motion: 'wave', amplitude: 0.15, background: '#FFFFFF', marks: ['#6F6F6F', '#8A8A8A', '#6F6F6F', '#FFFFFF', '#8A8A8A', '#6F6F6F', '#FFFFFF', '#8A8A8A'] });

export const WebCrops = () => (
  <Browser url="acreage.farm" page="bg-white text-[#141414]">
    <div className="absolute inset-y-0 left-[4cqw] right-[4cqw] border-x border-[#EDEDED]" />
    <div className="absolute inset-x-0 top-[7cqw] border-t border-[#EDEDED]" />
    <span className="absolute left-[6cqw] top-[2.4cqw] text-[1.6cqw] font-medium tracking-[-0.02em]">◎ Acreage</span>
    <span className="absolute right-[6cqw] top-[2.8cqw] flex gap-[2.4cqw] text-[1.05cqw] text-[#333]"><span>Features</span><span>Pricing</span><span>Resources</span></span>
    <span className="absolute left-[6cqw] top-[9.6cqw] flex items-center gap-[0.8cqw] text-[1cqw] text-[#555]">
      <span className="w-[1.5cqw] h-[1.5cqw] grid place-items-center bg-[#F26B1D] text-white text-[0.9cqw] font-semibold">A</span>
      Trusted by farms in 12 countries
    </span>
    <p className="absolute left-[6cqw] top-[13cqw] text-[5.4cqw] leading-[1] tracking-[-0.03em]">
      Crop forecasts<br /><span className="text-[#9A9A9A]">you can plan by</span>
    </p>
    <p className="absolute left-[58cqw] top-[13.6cqw] w-[32cqw] text-[1.15cqw] leading-[1.45] text-[#333]">
      Acreage reads soil, weather and satellite data for every field, then tells you what to plant, when to water and what the harvest will bring.
    </p>
    <div className="absolute left-[58cqw] top-[22.4cqw] flex gap-[0.8cqw] text-[1.1cqw]">
      <span className="h-[3.2cqw] px-[1.6cqw] flex items-center bg-[#141414] text-white">Book a demo</span>
      <span className="h-[3.2cqw] px-[1.6cqw] flex items-center bg-[#F1F1F1]">Sign in</span>
    </div>
    <Marks look={CONTOURS} over className="inset-x-[4cqw] top-[30cqw] h-[19cqw]" />
    <div className="absolute inset-x-[4cqw] top-[49cqw] bottom-0 border-t border-[#EDEDED] flex items-center justify-around text-[1.45cqw] text-[#B0B0B0]">
      <span className="font-semibold">Northfield</span><span className="font-serif">Grainline</span><span>tillage</span><span className="font-semibold tracking-[-0.03em]">ORCHARD &amp; CO</span><span className="font-serif italic">Harvest+</span><span>Ridgeway</span>
    </div>
  </Browser>
);

// ── Footer: travel ───────────────────────────────────────────────────────────

/** A landscape in tiny squares, from near white through lime and mint to deep blue, fading in
 *  from the top (the gradient Danny sent: lime to blue) */
const LANDSCAPE = spec({ rows: 30, cols: 88, mark: 'pixel', sizes: [0.9, 0.9], quantize: 6, field: 'turbulence-noise', motion: 'wave', amplitude: 0.15, background: '#FFFFFF', marks: ['#F7FFB8', '#E6FF45', '#7FF5B0', '#3FD2F2', '#2F8CF0', '#1F4E8C'] });

const FOOTER_COLUMNS: [string, string[]][] = [
  ['Trips', ['Europe', 'Asia', 'Rail passes', 'Ferries', 'Group trips']],
  ['Company', ['About us', 'Careers', 'Press', 'Partners', 'Contact']],
  ['Help', ['Bookings', 'Refunds', 'Insurance', 'Accessibility']],
  ['Legal', ['Privacy', 'Terms', 'Cookies', 'Sitemap']],
];

export const WebFooter = () => (
  <Browser url="northway.travel" page="bg-white text-[#141414]">
    <Marks look={LANDSCAPE} className="inset-x-0 top-[24cqw] bottom-0 [mask-image:linear-gradient(transparent,black_40%)]" />
    <span className="absolute left-[5cqw] top-[5cqw] text-[2cqw] font-semibold tracking-[-0.03em]">◢ Northway</span>
    <p className="absolute left-[5cqw] top-[9.2cqw] w-[26cqw] text-[1.15cqw] leading-[1.45] text-[#555]">Slow trips by train, ferry and road, booked together and changed in one tap.</p>
    <div className="absolute left-[5cqw] top-[15cqw] flex gap-[0.8cqw] text-[#333]">
      {[Globe, Mail, MessageCircle, Phone].map((Icon, i) => (
        <span key={i} className="w-[2.8cqw] h-[2.8cqw] grid place-items-center rounded-[0.6cqw] border border-[#D6D6D6] bg-white/70">
          <Icon className="w-[1.3cqw] h-[1.3cqw]" strokeWidth={1.75} />
        </span>
      ))}
    </div>
    <div className="absolute left-[44cqw] right-[5cqw] top-[5cqw] grid grid-cols-4 gap-[3cqw]">
      {FOOTER_COLUMNS.map(([head, links]) => (
        <div key={head} className="flex flex-col gap-[0.9cqw] text-[1.1cqw]">
          <span className="font-medium">{head}</span>
          {links.map((l) => <span key={l} className="text-[#555]">{l}</span>)}
        </div>
      ))}
    </div>
    <div className="absolute inset-x-[5cqw] top-[22.5cqw] pt-[1.4cqw] border-t border-[#DADADA] flex justify-between text-[1cqw] text-[#555]">
      <span>© 2026 Northway Travel Ltd. All rights reserved.</span>
      <span>Made for slow travellers</span>
    </div>
  </Browser>
);

// ── Sign in: bank ────────────────────────────────────────────────────────────

/** Tall slats in a soft glow, deep blue at the edges warming to peach in the middle */
const GLOW_SLATS = spec({ rows: 28, cols: 31, mark: 'pixel', shape: { width: 0.45, height: 1 }, sizes: [1, 1], field: 'distance-euclidean', origin: { x: 0.62, y: 0.45 }, invert: true, motion: 'ripple', amplitude: 0.2, background: '#1F4E8C', marks: ['#1F4E8C', '#2F8CF0', '#9CCBFF', '#FFC79E', '#FFB07A'] });

const FIELD = "h-[3.4cqw] px-[1.2cqw] flex items-center rounded-[0.6cqw] border border-[#D9D9D9] text-[1.1cqw]";

export const WebSignIn = () => (
  <Browser url="fernbank.com/sign-in" page="bg-white text-[#141414]">
    <div className="absolute inset-y-0 left-0 w-[36%] px-[4cqw]">
      <p className="mt-[4cqw] font-ds-display text-[1.8cqw] font-medium">Fernbank</p>
      <p className="mt-[7cqw] text-[2.6cqw] font-medium tracking-[-0.02em]">Welcome back</p>
      <p className="mt-[0.6cqw] text-[1.15cqw] text-[#777]">Sign in to your business account.</p>
      <p className="mt-[2.8cqw] text-[1cqw] text-[#555]">Email</p>
      <div className={cn(FIELD, "mt-[0.6cqw] text-[#999]")}>you@yourshop.com</div>
      <p className="mt-[1.6cqw] text-[1cqw] text-[#555]">Password</p>
      <div className={cn(FIELD, "mt-[0.6cqw] tracking-[0.2em]")}>••••••••••</div>
      <div className="mt-[2.4cqw] h-[3.6cqw] flex items-center justify-center rounded-[0.6cqw] bg-[#141414] text-white text-[1.15cqw]">Sign in</div>
      <p className="mt-[1.4cqw] text-center text-[1cqw] text-[#777]">Forgot your password?</p>
      <p className="absolute left-[4cqw] bottom-[3cqw] text-[1cqw] text-[#777]">New to Fernbank? <span className="text-[#141414] underline">Open an account</span></p>
    </div>
    <Marks look={GLOW_SLATS} className="inset-y-0 right-0 w-[64%]" />
  </Browser>
);

// ── Sign up: farm data ───────────────────────────────────────────────────────

/** Strokes turned by the flow in greens, a field of grass behind the card */
const GRASS = spec({ rows: 29, cols: 50, mark: 'tapered-bar', sizes: [0.6, 1.1], thickness: 3, field: 'flow-noise', flowScale: 1.6, motion: 'wave', amplitude: 0.3, background: '#163A0F', marks: ['#1E4D14', '#1E9E5A', '#C8F169'] });

export const WebSignUp = () => (
  <Browser url="acreage.farm/sign-up" page="bg-[#163A0F] text-[#141414]">
    <Marks look={GRASS} />
    <div className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[34cqw] px-[3cqw] py-[3cqw] rounded-[1.2cqw] bg-white", SHADOW)}>
      <p className="text-[1.5cqw] font-medium tracking-[-0.02em]">◎ Acreage</p>
      <p className="mt-[2cqw] text-[2.3cqw] font-medium tracking-[-0.02em]">Create your account</p>
      <p className="mt-[0.5cqw] text-[1.1cqw] text-[#777]">Start a free season. No card needed.</p>
      {[['Name', 'Ada Okafor'], ['Email', 'ada@greenvalley.farm'], ['Password', '••••••••••']].map(([label, value]) => (
        <div key={label}>
          <p className="mt-[1.4cqw] text-[1cqw] text-[#555]">{label}</p>
          <div className={cn(FIELD, "mt-[0.5cqw]", label === 'Password' ? "tracking-[0.2em]" : "text-[#999]")}>{value}</div>
        </div>
      ))}
      <div className="mt-[2cqw] h-[3.6cqw] flex items-center justify-center rounded-[0.6cqw] bg-[#1E4D14] text-white text-[1.15cqw]">Create account</div>
      <p className="mt-[1.4cqw] text-center text-[1cqw] text-[#777]">Already have an account? <span className="text-[#141414] underline">Sign in</span></p>
    </div>
  </Browser>
);
