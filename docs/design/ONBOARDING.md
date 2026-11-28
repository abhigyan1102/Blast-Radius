# BlastRadius onboarding art direction

Generated six large references before implementation: hero, workflow, final CTA, login, empty repository dashboard, and a dedicated feature accordion refinement. The generation run is `01a22089-3b61-7333-83cb-1100f8c69594` in Codex generated images. Each was inspected at readable scale; no crops were used as references.

Python seed 174 selected Cinematic Center, Geist, inline typography imagery, horizontal accordion, marquee; motion uses ScrollTrigger pinning and card stacking. The image-to-code component set is accordion slices, gapless grid, capability strip and vertical rhythm lines. Reduced-motion users receive readable static content.

## Extracted system

- Hero reference: two-line centered “See the impact. / Before you ship.”; a wide headline field, short subtitle, two equal-priority paths differentiated by solid and outline buttons. The dependency illustration occupies the lower third without metric badges. Implementation uses a 72rem headline container, 1.04 line-height, responsive 35–104px type, roughly 28px copy/CTA gaps and 48px desktop gutters.
- Feature refinement: an inline server image within the headline, then three contiguous panels. The expanded panel spans 1.5 fractions and the other two each span 1 fraction: 3.5/3.5 fills the row. `grid-auto-flow: dense`; the active column expands without gaps. Keyboard and touch activation work alongside hover. Mobile uses three complete single-column rows.
- Workflow reference: pinned left heading, three right panels separated by thin rules, final pale lime panel. Implementation keeps every claim accurate: static repository inventory and workbook simulation are distinct. No generated claims about real infrastructure mapping were retained.
- CTA reference: full-width lime field, large two-line heading and charcoal action, followed by a quiet footer. The extra sections invented by generation were not used.
- Login reference: roughly 52/48 split with a diagram and context statement left, unboxed white form right. Labels sit above full-width 49px inputs, the password reveal button is labeled, the action is full width. Mobile removes decorative art and retains the complete form.
- Dashboard reference: narrow 238px sidebar, single main surface, breadcrumb, heading and one repository form, open network art, fine horizontal separators. Private access is a progressive disclosure. Saved reports use flat rows, not nested cards. No fabricated repositories or risk scores.

Palette: #f6f7f2 paper, #18221b charcoal, #d4ef81 lime, #d5d8cf rules. Geist throughout; corners 5–8px; no glow or purple gradients. Decorative networks are SVG so they stay crisp and do not masquerade as actual results. The existing generated server image is reused as the small inline feature asset.

Desktop/home/login/dashboard screenshots were visually inspected. Mobile widths 320 and 390 and laptop width 1280 were checked for overflow and CTA visibility. Motion pin/stack behavior is enabled only on wide screens without reduced-motion preference.
