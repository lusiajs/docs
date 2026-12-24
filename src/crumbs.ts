import { guidePath, pageLink, referencePath } from "./page-link.ts";

// One step of a breadcrumb. A step with no href is the current page.
export interface Crumb {
  label: string;
  href?: string;
  back?: boolean;
  code?: boolean;
}

/** The crumbs above a Guide section: Guide, its group, then the section. */
export function guideCrumbs(groupLabel: string, groupFirstId: string, name: string): Crumb[] {
  return [
    { label: "Guide", href: guidePath },
    { label: groupLabel, href: pageLink(guidePath, groupFirstId) },
    { label: name, code: true },
  ];
}

/** The crumbs above a Reference card: Reference, its kind, then the entry. */
export function referenceCrumbs(kindLabel: string, name: string): Crumb[] {
  return [
    { label: "Reference", href: referencePath, back: true },
    { label: kindLabel },
    { label: name, code: true },
  ];
}
