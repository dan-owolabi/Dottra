import { Plus } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import './landing.css';

const QUESTIONS = [
  { q: "What is Dottra?", a: "Dottra is a generative pattern and motion design tool that helps you create, customise and animate unique visual patterns using simple, intuitive controls." },
  { q: "Who is Dottra for?", a: "Dottra is built for designers, developers, motion designers and creatives who want more control over the patterns and visuals they create." },
  { q: "Do I need design or coding experience?", a: "No. You can create and customise patterns directly in the editor without writing code. Developers can also export patterns as React components." },
  { q: "What can I create with Dottra?", a: "You can create static and animated generative patterns for websites, social media, presentations, branding, motion graphics and other digital experiences." },
  { q: "What export formats are supported?", a: "Dottra supports MP4, GIF, PNG and SVG exports. You can also export your creations as React components." },
  { q: "Can I use my patterns in websites and applications?", a: "Yes. Export your patterns as React components and integrate them into your digital products." },
  { q: "Can I share my creations?", a: "Yes. Dottra supports shareable links, making it easier to share your patterns with other people." },
  { q: "Are my creations automatically saved?", a: "Yes. Your work is automatically saved to your account so you can continue where you left off." },
  // Danny's answer on commercial use and pricing (15 Nov 2026), until terms and plans exist
  { q: "Can I use Dottra for commercial projects?", a: "Yes. The patterns you make are yours to use in personal and commercial work." },
  { q: "Is Dottra free to use?", a: "Yes, Dottra is free while it's in early access." },
];

/**
 * The heading on the left, the questions on the right as an accordion (the FAQ layout of Bucket
 * and Seamless on saaspo.com). Rows are native <details> sharing a name, so one is open at a
 * time and the keyboard works without any script. Nothing animates height: the plus turns to a
 * cross and the answer fades in (landing.css).
 */
export function Faq() {
  return (
    <section id="faq" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px] grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-[40px] md:gap-[80px]">
      <SectionHeader title="Curious about Dottra?" line="Here are some answers to help you get started and make the most of your creative experience." className="md:self-start" />
      <div className="border-b border-ds-hairline">
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} name="faq" data-reveal="up" data-stagger="40" className="group border-t border-ds-hairline">
            <summary className="flex items-center justify-between gap-[24px] py-[24px] cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[18px] leading-[26px] font-medium text-ds-fg-strong rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
              {q}
              <Plus aria-hidden="true" strokeWidth={1.5} className="shrink-0 w-[22px] h-[22px] text-ds-fg-muted transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-open:rotate-45" />
            </summary>
            <p className="faq-answer -mt-[8px] pb-[24px] pr-[46px] text-[16px] leading-[24px] text-ds-fg-muted text-pretty">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
