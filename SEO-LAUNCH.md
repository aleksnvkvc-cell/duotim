# SEO launch checklist
- Configure verified custom domain in GitHub Pages and DNS; enforce HTTPS.
- Run python3 scripts/migrate_domain.py https://YOUR-DOMAIN/ first as dry run, then with --apply; run python3 scripts/seo_audit.py.
- Verify canonical URLs, redirects, root robots.txt, sitemap, image URLs, and 404 behavior on production.
- Verify Google Search Console and Bing Webmaster Tools; submit sitemap.xml.
- Verify Google Business Profile, consistent address and phones, real service areas, and genuine customer reviews. No fabricated locations or reviews.
- Configure analytics only with actual measurement ID and appropriate privacy/consent controls. Track successful inquiries and phone/WhatsApp clicks separately.
- Run mobile and desktop Lighthouse, PageSpeed Insights, keyboard checks and contact form tests.
- Use Search Console and Keyword Planner to validate query demand; do not treat target phrases as measured volumes.
- Publish real project case studies with permission; seek relevant supplier and local business citations, not purchased links.
- No hreflang until real translated pages exist. No artificial city doorway pages.
- Google guidance: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Image guidance: https://developers.google.com/search/docs/appearance/google-images
- AI guidance: https://developers.google.com/search/docs/appearance/ai-features

## Responsive and image-indexing verification
- All eight public pages use the separate, cacheable `assets/responsive-refinements.css` layer after their generated entry bundles. It is deliberately independent of the first-screen CSS build so the base visual theme remains unchanged.
- Check short and landscape screens, large text, menu keyboard focus, the inquiry table's horizontal scrolling, and ensure every section remains readable rather than forcing overflow into adjacent sections.
- Catalogue images use native lazy loading; work images keep the existing visibility-based loader, real image links and gallery noscript fallbacks. Image URLs are included in the sitemap. Submit it in Search Console after deployment.
- On a GitHub Pages project URL, `/duotim/robots.txt` is inside the project. Robots instructions are host-root scoped; verify the actual host-root robots.txt or use the verified custom domain. The sitemap can be submitted directly.

## Local search priorities — 2026-12-26
- Primary: PVC stolarija Žabari / opština Žabari (Vlaški Do and all 15 settlements).
- Secondary: PVC stolarija Požarevac and PVC stolarija Veliko Gradište; track Latin, Cyrillic and unaccented queries in Search Console. This is a target, not a measured rank.
- Use the genuine service-area page and its three sections, the existing gallery, and the actual Vlaški Do business address. Do not create duplicate city pages or imaginary offices.
- In verified Google Business Profile, confirm actual service areas, primary category, website, phone, opening hours and recent genuine photographs. Do not add keywords to the business name or fake reviews.
- Submit sitemap and request recrawl of home and service-area page in Search Console; monitor impressions, clicks, average position and inquiry conversions by query over time.
- Google local ranking guidance: https://support.google.com/business/answer/7091
- Recrawl guidance: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
