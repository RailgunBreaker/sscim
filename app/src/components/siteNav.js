/* The four destinations in the site header, in order. One list, read by the
   React header (SiteHeader.jsx) and by the static documentation generator
   (scripts/build-doc-pages.mjs), so the two headers cannot disagree. */
export const NAV = [
  { id: 'home', href: 'index.html', label: 'Home', icon: 'grid' },
  { id: 'intro', href: 'intro.html', label: 'Guide', icon: 'compass' },
  { id: 'docs', href: 'docs.html', label: 'Documentation', icon: 'book' },
  { id: 'updates', href: 'updates.html', label: 'Updates', icon: 'spark' },
];
