import type { ApiGroup } from "lusiajs/api";

// A named sub-group inside a group. Its entries are api ids, in learning order.
export interface GuideSubgroup {
  id: string;
  label: string;
  entries: string[];
}

// A group of the Guide, in learning order. Entries that sit directly in the group come first, then the sub-groups.
export interface GuideGroup {
  group: ApiGroup;
  label: string;
  intro: string;
  icon: string;
  color: string;
  entries?: string[];
  subgroups?: GuideSubgroup[];
}

// The Guide's learning path. Reference types come last in the group they belong to. The Guide leaves them out.
export const guidePlan: GuideGroup[] = [
  {
    group: "basics",
    label: "Start",
    intro: "What Lusia is, how to make a project, then your first script and markup.",
    icon: "school",
    color: "var(--pink)",
    entries: ["lusia-intro", "start-project", "script", "expr", "load-env"],
  },
  {
    group: "reactivity",
    label: "Variables",
    intro: "A variable holds a value. When it changes, the markup that reads it updates.",
    icon: "bolt",
    color: "var(--lavender)",
    entries: [
      "reactivity-overview",
      "variable",
      "variable-update",
      "variable-compute",
      "variable-auto-run",
      "variable-watch",
      "variable-instance-on-update",
      "variable-set-global",
      "variable-get-global",
      "variable-type",
      "computed-variable-type",
    ],
  },
  {
    group: "events",
    label: "Events and input",
    intro: "Run code on clicks and key presses. Keep inputs in step with variables.",
    icon: "ads_click",
    color: "var(--rose)",
    entries: [
      "events-overview",
      "event",
      "on-name",
      "bind-value",
      "bind-prop",
      "bind-element",
      "listen",
      "event-value",
      "keep-running",
      "form",
      "keep-focus",
    ],
  },
  {
    group: "flow",
    label: "Flow",
    intro: "Show, hide and repeat markup with IF, EACH and FOR. Handle crashes and slow images.",
    icon: "alt_route",
    color: "var(--lemon)",
    entries: ["flow-overview", "if", "elseif", "else", "each", "each-lazy", "for", "try", "catch", "img-loading", "fallback"],
  },
  {
    group: "components",
    label: "Components",
    intro:
      "Split a page into files. Pass props in, place children with CONTENT, and attach components by code.",
    icon: "widgets",
    color: "var(--mint)",
    entries: [
      "components-overview",
      "component-tag",
      "props",
      "props-guide",
      "child-to-parent",
      "spread",
      "content",
      "content-at",
      "render",
      "lifecycle",
      "attach",
      "detach",
      "on-attach",
      "on-detach",
      "loading",
      "options",
      "head",
      "portal",
      "use",
      "recursive-components",
      "html",
      "component",
      "instance",
      "props-type",
    ],
  },
  {
    group: "styling",
    label: "Styling",
    intro:
      "Each component has its own CSS. Scoped, tree and global rules control where it applies.",
    icon: "palette",
    color: "var(--sky)",
    entries: [
      "styling-overview",
      "style",
      "class-name",
      "style-name",
      "style-scoped",
      "style-global",
      "scoped",
      "global",
      "inline-global",
      "screen-sizes",
      "screen",
      "style-screen-if",
      "style-screen-mixin",
      "config-screens",
    ],
  },
  {
    group: "motion",
    label: "Motion",
    intro:
      "Animate any element with the animate attribute. Start with a first animation, then tune timing and triggers.",
    icon: "animation",
    color: "var(--peach)",
    subgroups: [
      {
        id: "first-animation",
        label: "First animation",
        entries: ["motion-overview", "animate", "animate-type", "animate-options"],
      },
      {
        id: "timing",
        label: "Timing and easing",
        entries: ["ease", "preset", "keyframes-type", "animate-item"],
      },
      {
        id: "configuration",
        label: "Configuration",
        entries: ["config"],
      },
      {
        id: "triggers",
        label: "Triggers",
        entries: [
          "on",
          "hover-area",
          "mouse-move",
          "controller",
          "animate-space-page",
          "animate-space",
        ],
      },
      {
        id: "runtime",
        label: "Runtime settings",
        entries: ["set-config", "scope", "set-config-global"],
      },
      {
        id: "scroll",
        label: "Scroll",
        entries: ["scroll-at", "edge"],
      },
      {
        id: "layout",
        label: "Layout",
        entries: ["layout", "glide"],
      },
      {
        id: "advanced",
        label: "Advanced",
        entries: ["midway", "interpolate"],
      },
    ],
  },
  {
    group: "routing",
    label: "Routing",
    intro: "Each address shows its own page. Read the path and the values in the address, and set the path to move.",
    icon: "route",
    color: "var(--pink)",
    entries: ["path", "path-match", "params", "config-routes", "config-loading-page", "config-error-page"],
  },
  {
    group: "testing",
    label: "Testing",
    intro: "Load components in bun test, use them like a visitor does, and check what they show.",
    icon: "science",
    color: "var(--lavender)",
    entries: ["test-setup", "test-render", "test-page", "test-settle"],
  },
];
