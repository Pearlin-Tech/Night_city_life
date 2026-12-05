import Link from "next/link";
import { OpeningSequence } from "@/components/city/OpeningSequence";
import { SITE_META } from "@/data/site";

export default function HomePage() {
  return (
    <main>
      <OpeningSequence />

      <section
        id="intro-overview"
        tabIndex={-1}
        className="intro-overview"
        aria-labelledby="intro-overview-heading"
      >
        <div className="intro-overview__inner">
          <div>
            <p className="intro-overview__kicker">
              {SITE_META.overviewKicker}
            </p>
            <h2 id="intro-overview-heading" className="intro-overview__heading">
              {SITE_META.overviewTitle}
            </h2>
            <p className="intro-overview__body">{SITE_META.overviewSummary}</p>
          </div>

          <aside className="intro-overview__meta" aria-label="Profile details">
            <div>
              <p className="intro-overview__meta-label">Education &amp; Focus</p>
              <p className="intro-overview__meta-value">
                Integrated CSE + MBA student at Nirma University · Product
                thinking, UI/UX design, and frontend development.
              </p>
            </div>

            <div>
              <p className="intro-overview__meta-label">Public profiles</p>
              <div className="intro-overview__links">
                {SITE_META.confirmedLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-link"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
              <a href="#city-opening" className="back-to-skyline">
                Return to the opening view
              </a>
              <Link href="/room" className="back-to-skyline">
                Standalone room preview
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
