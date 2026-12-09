import type { Metadata } from "next";
import { AccordionSection } from "@/components/accordion-section";
import { FeedbackForm } from "@/components/feedback-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
// About-only tokens and base styles; the shared nav and footer come from src/site/shell.css.
import "./site-shell.css";
import "./about.css";
import { school } from "@/site/school";
import about from "@content/pages/about.json";

export const metadata: Metadata = {
  title: "About — Sharda Public School",
};

// Words and image paths for this page live in content/pages/about.json; school facts (phones,
// emails, affiliation) come from school-data.json via @/site/school.
const { header, contact, principal, admissions, help, testimonials, ctaStrip } = about;
const helpPhones = [school.phones.admissions, ...school.phones.office];

export default function AboutPage() {
  return (
    <>
      <SiteNav active="/about" />

      <main className="about">
        {/* ═══ PAGE HEAD ═══ */}
        <header className="page-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="head-photo" src={header.headPhoto} alt={header.headPhotoAlt ?? ""} fetchPriority="high" />
          <div className="crumb">{header.crumb}</div>
          <h1>{header.title}</h1>
          <p className="lede">{header.lede}</p>
        </header>

        {/* ═══ SCHOOL CONTACT ═══ */}
        {contact.visible && (
        <AccordionSection id="contact" className="contact-section" defaultOpen>
          <div className="sec-head-row">
            <div>
              <div className="sec-eyebrow">{contact.eyebrow}</div>
              <h2 className="sec-title">{contact.title}</h2>
              <p className="sec-intro">{contact.intro}</p>
            </div>
          </div>

          <div className="contact-grid">
            <div className="contact-card">
              <h3>{contact.cardTitle}</h3>
              <div className="sub">{contact.cardSubtitle}</div>
              <div className="contact-rows">
                <div className="crow">
                  <div className="lbl">{contact.juniorLabel}</div>
                  <div className="val">
                    <span className="strong">{contact.juniorClasses}</span>
                    {contact.juniorAddressLine1}
                    <br />
                    {contact.juniorAddressLine2}
                  </div>
                </div>
                <div className="crow">
                  <div className="lbl">{contact.seniorLabel}</div>
                  <div className="val">
                    <span className="strong">{contact.seniorClasses}</span>
                    {contact.seniorAddressLine1}
                    <br />
                    {contact.seniorAddressLine2}
                    <small>{contact.seniorNote}</small>
                  </div>
                </div>
                <div className="crow">
                  <div className="lbl">{contact.phoneLabel}</div>
                  <div className="val">
                    <a href={school.phones.admissions.tel}>{school.phones.admissions.label}</a> &nbsp;·&nbsp;{" "}
                    <a href={school.phones.office[0].tel}>{school.phones.office[0].label}</a>
                    <small>Also {school.phones.office[1].label} and {school.phones.office[2].label}</small>
                  </div>
                </div>
                <div className="crow">
                  <div className="lbl">{contact.emailLabel}</div>
                  <div className="val">
                    <a href={`mailto:${school.email.general}`}>{school.email.general}</a>
                  </div>
                </div>
                <div className="crow">
                  <div className="lbl">{contact.admissionsLabel}</div>
                  <div className="val">
                    <a href={`mailto:${school.email.admissions}`}>{school.email.admissions}</a>
                    <small>{school.admissionHours}</small>
                  </div>
                </div>
                <div className="crow">
                  <div className="lbl">{contact.affiliationLabel}</div>
                  <div className="val">
                    <span className="strong">{contact.affiliationBoard}</span>
                    CBSE Affiliation No. {school.affiliationNumber}
                    <small>Established {school.established} · Nursery to Class XII</small>
                  </div>
                </div>
              </div>
            </div>

            <aside className="map-card">
              <div className="pin">{contact.mapPin}</div>
              <h4>{contact.mapTitle}</h4>
              <p>{contact.mapText}</p>
              <div className="map-svg-wrap">
                <svg viewBox="0 0 300 180" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.4" />
                    </pattern>
                  </defs>
                  <rect width="300" height="180" fill="url(#grid)" />
                  <path d="M 0 110 Q 80 60 160 90 T 300 70" stroke="rgba(232,160,48,0.7)" strokeWidth="1.5" fill="none" />
                  <circle cx="160" cy="90" r="6" fill="rgba(232,160,48,0.9)" />
                  <circle cx="160" cy="90" r="14" fill="none" stroke="rgba(232,160,48,0.4)" strokeWidth="1" />
                </svg>
                <span>{contact.mapCaption}</span>
              </div>
              <div className="map-meta">
                {contact.mapFacts.map((f) => (
                  <div key={f.label}>
                    <div className="k">{f.label}</div>
                    <div className="v">{f.value}</div>
                  </div>
                ))}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="map-photo"
                src={contact.mapPhoto}
                width={1200}
                height={800}
                alt={contact.mapPhotoAlt}
                loading="lazy"
              />
            </aside>
          </div>
        </AccordionSection>
        )}

        {/* ═══ PRINCIPAL ═══ */}
        {principal.visible && (
        <AccordionSection id="principal" className="principal-section">
          <div className="sec-head-row">
            <div>
              <div className="sec-eyebrow">{principal.eyebrow}</div>
              <h2 className="sec-title">{principal.title}</h2>
            </div>
          </div>

          <div className="principal-grid">
            <div className="pp-portrait">
              <div className="pp-name-card">
                <div className="nm">{school.principal}</div>
                <div className="ti">{principal.nameCardTitle}</div>
              </div>
            </div>
            <div className="pp-body">
              {/* Verbatim from the Principal's message (school-data.json → leadership.principal). */}
              <blockquote className="pp-quote">{principal.quote}</blockquote>
              {principal.paragraphs.map((text) => (
                <p className="pp-text" key={text}>
                  {text}
                </p>
              ))}

              <div className="pp-contact">
                <div>
                  <div className="k">{principal.emailLabel}</div>
                  <div className="v">
                    <a href={`mailto:${school.email.general}`}>{school.email.general}</a>
                  </div>
                </div>
                <div>
                  <div className="k">{principal.officeLabel}</div>
                  <div className="v">{school.phones.office[0].label}</div>
                </div>
                <div>
                  <div className="k">{principal.meetingsLabel}</div>
                  <div className="v">{principal.meetingsValue}</div>
                </div>
              </div>

              <div className="pp-cta">
                <a href={`mailto:${school.email.general}`}>{principal.buttonLabel}</a>
              </div>
            </div>
          </div>
        </AccordionSection>
        )}

        {/* ═══ ADMISSIONS ═══ */}
        {admissions.visible && (
        <AccordionSection id="admissions" className="adm-section">
          <div className="sec-head-row">
            <div>
              <div className="sec-eyebrow">{admissions.eyebrow}</div>
              <h2 className="sec-title">{admissions.title}</h2>
              <p className="sec-intro">{admissions.intro}</p>
            </div>
          </div>

          <div className="adm-grid">
            <aside className="adm-aside">
              <h4>{admissions.asideTitle}</h4>
              <p>{admissions.asideText}</p>
              <div className="adm-key">
                {admissions.keyFacts.map((d) => (
                  <div className="adm-key-row" key={d.label}>
                    <span className="k">{d.label}</span>
                    <span className="v">{d.value}</span>
                  </div>
                ))}
              </div>
              <a href={admissions.buttonLink} className="btn">
                {admissions.buttonLabel}
              </a>
            </aside>

            <div className="adm-steps">
              {admissions.steps.map((s) => (
                <div className="adm-step" key={s.number}>
                  <div className="num">{s.number}</div>
                  <div>
                    <div className="meta">{s.meta}</div>
                    <h5>{s.title}</h5>
                    <p>{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AccordionSection>
        )}

        {/* ═══ HELP & FEEDBACK ═══ */}
        {help.visible && (
        <AccordionSection id="help" className="twocol-section">
          <div className="twocol">
            <div className="help-card">
              <div className="sec-eyebrow">{help.eyebrow}</div>
              <h3 className="card-title">{help.title}</h3>
              <p className="card-sub">
                {`${help.subtitle} `}
                {school.admissionHours}.
              </p>

              <div className="help-list">
                {help.lines.map((h, i) => (
                  <div className="help-row" key={helpPhones[i].label}>
                    <div className="help-icon">{h.icon}</div>
                    <div className="name">
                      {h.name}
                      <small>{h.note}</small>
                    </div>
                    <a className="num" href={helpPhones[i].tel}>
                      {helpPhones[i].label}
                    </a>
                  </div>
                ))}
              </div>

              <div className="help-extra">
                <div className="k">{help.extraTitle}</div>
                <div className="v">
                  {`${help.extraBefore} `}
                  <a href={`mailto:${school.email.general}`}>{school.email.general}</a>
                  {` ${help.extraAfter}`}
                </div>
              </div>
            </div>

            <div className="fb-card">
              <div className="sec-eyebrow">{help.feedbackEyebrow}</div>
              <h3 className="card-title">{help.feedbackTitle}</h3>
              <p className="card-sub">{help.feedbackSubtitle}</p>
              <FeedbackForm />
            </div>
          </div>
        </AccordionSection>
        )}

        {/* ═══ TESTIMONIALS ═══ */}
        {testimonials.visible && (
        <AccordionSection id="testimonials" className="testi-section">
          <div className="sec-head-row">
            <div>
              <div className="sec-eyebrow">{testimonials.eyebrow}</div>
              <h2 className="sec-title">{testimonials.title}</h2>
              <p className="sec-intro">{testimonials.intro}</p>
            </div>
          </div>

          <div className="testi-grid">
            {testimonials.items.map((t) => (
              <article className="testi" key={t.name}>
                <div className="quote-mark">{testimonials.quoteMark}</div>
                <div className="stars">{t.stars}</div>
                <blockquote>{t.quote}</blockquote>
                <div className="testi-foot">
                  <div className={t.tone ? `testi-av ${t.tone}` : "testi-av"}>{t.initials}</div>
                  <div className="testi-info">
                    <div className="name">{t.name}</div>
                    <div className="role">{t.role}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </AccordionSection>
        )}

        {/* ═══ CTA STRIP ═══ */}
        <div className="cta-strip">
          <h3>
            {`${ctaStrip.titleBefore} `}
            <em>{ctaStrip.titleEmphasis}</em>
            {` ${ctaStrip.titleAfter}`}
          </h3>
          <a href={ctaStrip.buttonLink}>{ctaStrip.buttonLabel}</a>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
