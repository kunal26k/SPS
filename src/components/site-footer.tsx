import site from "@content/site.json";
import { school } from "@/site/school";
import { siteLinks } from "@/site/links";

const { footer } = site;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={footer.crestImage} alt={footer.crestAlt} />
          <p>{footer.about}</p>
          <p className="footer-affil">
            CBSE Affiliated · Aff. No. {school.affiliationNumber} · Almora, Uttarakhand · Est. {school.established}
          </p>
        </div>
        <div className="footer-col">
          <h5>{footer.exploreHeading}</h5>
          <ul>
            {siteLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer-col">
          <h5>{footer.admissionsHeading}</h5>
          <ul>
            {footer.admissionsLinks.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer-col">
          <h5>{footer.contactHeading}</h5>
          <ul>
            <li>
              <a href={school.phones.admissions.tel}>{school.phones.admissions.label}</a>
            </li>
            <li>
              <a href={school.phones.office[0].tel}>{school.phones.office[0].label}</a>
            </li>
            <li>
              <a href={`mailto:${school.email.general}`}>{school.email.general}</a>
            </li>
            <li>
              <a href={`mailto:${school.email.admissions}`}>{school.email.admissions}</a>
            </li>
            <li>
              <a href={school.whatsapp}>{footer.whatsappLabel}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <p>{footer.copyright}</p>
        <div className="footer-motto">
          {school.motto} · {school.mottoMeaning}
        </div>
      </div>
    </footer>
  );
}
