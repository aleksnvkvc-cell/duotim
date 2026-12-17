# Duo Tim website

Use emoji for website interface icons, including new buttons and links. Use the gold flyer palette for emoji and the original full-color brand marks for Facebook and Instagram. Keep text labels for links and use accessible names for icon-only controls. Preserve the Duo Tim logo, product imagery, and technical drawings.

Use open sections, lists, or rows for website content. Avoid card and tile layouts with boxed backgrounds, rounded containers, or drop shadows. Keep buttons, form fields, and image controls recognizable and accessible.

## UI/UX Pro Max design workflow

Reference: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill

Treat UI UX Pro Max as a design-review methodology, not as a runtime dependency. If its local skill files and scripts are installed in the development environment, consult its design-system and UX guidance before redesigning components. Do not claim the full skill is installed merely because this reference exists.

### Duo Tim design constraints
- Preserve the approved Premium Architectural Industrial theme: graphite #25282c content, silver navigation, gold #fbb400 accents, original logo and yellow V line, ALU/PVC title treatment. Do not introduce unrelated palettes or pink UI.
- Keep the logo and the symmetric yellow V-shaped line beneath it aligned across viewport sizes.
- Preserve the recognizable hero image presentation, avoiding black letterboxing around product photographs.
- Prefer open, clean typography and layouts rather than decorative cards or excessive visual effects.
- Keep existing contact phone numbers, messaging destinations, product categories, and social links functional. On the contact page, match the taskbar's icons and show phone numbers in their respective contact sections.
- Use real product photographs already approved for the site; avoid placeholder imagery.
- Optimize for mobile-first layouts, readable contrast, keyboard access, semantic HTML, and descriptive alt text.

### Performance and quality gates
- Avoid nonessential animations and layout shifts. The approved homepage uses GSAP 3.13.0 loaded asynchronously, with an off toggle and reduced-motion support; keep all other pages static and ensure content works when GSAP fails.
- Use responsive image sizing, explicit dimensions, lazy loading for below-the-fold images, and appropriate modern image formats when compatible.
- Keep the hero/LCP image prioritized rather than lazy-loaded.
- Check layouts at 360px, 768px, and 1440px and verify navigation, contact links, galleries, and forms.
- Before committing UI changes, review consistency, spacing, hierarchy, responsiveness, accessibility, and performance. Prefer targeted improvements over full rewrites.

## Featured project presentation
Adapted from 21st.dev Featured Project Hero by ibrandify (https://21st.dev/@ibrandify/components/featured-project-hero), using vanilla HTML/CSS/JS. Use the existing real work photos and no fictitious portfolio details. Preserve existing contact and configurator logic.

## Typography
Use Barlow as the single text font family throughout the site, with weights 400–800 and Latin Extended support for Serbian Latin. Keep native emoji fonts for emoji and preserve original brand logo artwork.

## Optimized entry pages
The homepage and contact page load generated CSS bundles and self-hosted Barlow fonts. After changing shared styles, run `npm ci && npm run build:styles` and commit both generated `assets/*-fast.min.css` files. Preserve the source CSS files used by other pages. Responsive photo derivatives under `assets/fast` must preserve the approved source photographs and proportions.

Entry bundles also generate inline first-screen styles in index.html and kontakt.html; commit those HTML outputs after rebuilding. Preserve the deferred stylesheet fallback for visitors without JavaScript and the local fonts, and test the first screen when the deferred stylesheet is unavailable. The optional intro fade now uses native Web Animations, avoiding an external animation download.

## Screen-sized sections
All eight main pages use screen-fit.css and screen-fit.js. Long collections are paged at readable size using the actual available screen height. Never clip content or scale text to force a fit. Preserve original fields and IDs when paginating the configurator, keep all content available without JavaScript, and test both 360x640 and 360x900 as well as tablet and desktop.
