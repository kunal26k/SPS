// Primary website navigation, shared by the nav and footer. Edit it in content/site.json.
import site from "@content/site.json";

export const siteLinks: { href: string; label: string }[] = site.nav.links;
