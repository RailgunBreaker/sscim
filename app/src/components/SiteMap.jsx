import { SITE_SECTIONS, SITE_MAP_FOOTNOTE } from './siteMapLinks.js';
import BrandLogo from '../ui/BrandLogo.jsx';

/* ====================================================================
   SiteMap — every page of the project, at the bottom of every page.

   Styled by `.site-foot` in ui/css.js, which every page loads, so the same
   markup renders identically here and in the static HTML the document
   generator emits from the same link list.

   A brand column leads, saying in one sentence what the site is and what it
   is not; the four link columns follow. `current` marks the page you are on
   rather than hiding it, so the map has the same shape everywhere.
   ==================================================================== */

export default function SiteMap({ current, prefix = '' }) {
  const href = (link) => (link.external ? link.href : `${prefix}${link.href}`);

  return (
    <footer className="site-foot">
      <nav className="shell" aria-label="Site map">
        <div className="foot-grid">
          <div className="foot-brand">
            <BrandLogo height={36} title="SSCIM" />
            <p>Trace how a disruption moves through the semiconductor supply chain — with the arithmetic shown.</p>
            <span className="badge"><span className="dot" aria-hidden="true" />Research prototype · not investment advice</span>
          </div>
          <div className="cols">
            {SITE_SECTIONS.map((section) => (
              <div key={section.heading}>
                <h2>{section.heading}</h2>
                <ul className="bare">
                  {section.links.map((link) => {
                    const here = link.id && link.id === current;
                    return (
                      <li key={link.href}>
                        {here ? (
                          <span
                            aria-current="page"
                            style={{ display: 'block', fontSize: 'var(--t-small)', color: 'var(--ink)', fontWeight: 600 }}
                          >
                            {link.label}
                          </span>
                        ) : (
                          <a
                            href={href(link)}
                            {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          >
                            {link.label}
                          </a>
                        )}
                        <small>{here ? 'You are here' : link.note}</small>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="fine">{SITE_MAP_FOOTNOTE}</p>
      </nav>
    </footer>
  );
}
