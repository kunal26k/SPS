import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SiteAccordion } from "./site-accordion";
import { SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";
import { renderTemplate } from "@/site/render-template";

type Props = {
  /** Folder under src/site holding template.html; its words and images live in content/pages/<page>.json. */
  page: "home" | "academics" | "admissions";
  route: string;
  overHero?: boolean;
};

// Wraps a maintained page body in the shared nav and footer. The body is the page's
// template.html filled from content/pages/<page>.json (see render-template.ts), rendered as
// HTML so its own inline scripts (reveal animations, FAQ, calendar) run as designed;
// on tablets and phones its sections become the design's accordion.
export function SitePage({ page, route, overHero }: Props) {
  const template = readFileSync(join(process.cwd(), "src", "site", page, "template.html"), "utf8");
  const content: object = JSON.parse(readFileSync(join(process.cwd(), "content", "pages", `${page}.json`), "utf8"));
  const html = renderTemplate(template, content);
  return (
    <>
      <SiteNav active={route} overHero={overHero} />
      <div data-site-page={page} style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
      <SiteAccordion page={page} skip={page === "home" ? "home" : ""} />
      <SiteFooter />
    </>
  );
}
