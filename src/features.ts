import devStartSource from "./components/features/DevStartDemo.lusia?raw";
import flowSource from "./components/features/FlowDemo.lusia?raw";
import loadingSource from "./components/features/LoadingDemo.lusia?raw";
import motionSource from "./components/features/MotionDemo.lusia?raw";
import portalSource from "./components/features/PortalDemo.lusia?raw";
import scopedSource from "./components/features/ScopedDemo.lusia?raw";
import scrollSource from "./components/features/ScrollDemo.lusia?raw";
import terminalSource from "./components/features/TerminalMock.lusia?raw";
import treeSource from "./components/features/TreeNode.lusia?raw";
import updateSource from "./components/features/UpdateDemo.lusia?raw";

// The Home features, in scroll order. Each card shows one feature with its demo and code.
// covers lists the API ids the card shows. Every framework feature must be on a card or in guideOnly.
export const features = [
  {
    key: "motion",
    number: "01",
    tag: "Motion",
    title: "Motion is built in",
    benefit:
      "Pick a preset and a moment: load, hover, scroll or remove. One animate attribute does it.",
    icon: "motion_photos_auto",
    tone: "var(--sky)",
    covers: ["animate", "on", "preset"],
  },
  {
    key: "scroll",
    number: "02",
    tag: "Scroll",
    title: "Scroll-driven, no library",
    benefit: "Elements follow the scroll. They rise, fade and turn as you move.",
    icon: "swipe_vertical",
    tone: "var(--lavender)",
    covers: ["edge"],
  },
  {
    key: "updates",
    number: "03",
    tag: "Reactive",
    title: "Surgical updates",
    benefit: "Change a variable and only the text that reads it updates.",
    icon: "bolt",
    tone: "var(--pink)",
    covers: ["variable", "variable-compute"],
  },
  {
    key: "flow",
    number: "04",
    tag: "Lists",
    title: "Shuffle with grace",
    benefit: "Keyed EACH items glide to their new place when the list changes.",
    icon: "shuffle",
    tone: "var(--mint)",
    covers: ["each", "layout"],
  },
  {
    key: "tree",
    number: "05",
    tag: "Components",
    title: "Infinite trees",
    benefit: "A component can use itself. One small file builds a tree of any depth.",
    icon: "account_tree",
    tone: "var(--lemon)",
    covers: ["component-tag", "recursive-components", "props"],
  },
  {
    key: "scoped",
    number: "06",
    tag: "Styles",
    title: "Styles stay home",
    benefit:
      "Styles in a scoped block only touch their own component. Two components can use the same class name without clashing.",
    icon: "palette",
    tone: "var(--peach)",
    covers: ["style", "style-scoped"],
  },
  {
    key: "loading",
    number: "07",
    tag: "Loading",
    title: "Loading and fallback built in",
    benefit:
      "Show one thing while a picture or component loads, and another when it fails.",
    icon: "hourglass_top",
    tone: "var(--lavender)",
    covers: [
      "loading",
      "img-loading",
      "fallback",
      "try",
      "catch",
      "config-loading-page",
      "config-error-page",
    ],
  },
  {
    key: "portal",
    number: "08",
    tag: "Portals",
    title: "Popups leave the box",
    benefit:
      "PORTAL puts a popup elsewhere on the page, so the box around it cannot cut it off.",
    icon: "open_in_new",
    tone: "var(--pink)",
    covers: ["portal"],
  },
  {
    key: "start",
    number: "09",
    tag: "Tooling",
    title: "Zero to running",
    benefit: "One command creates a project. bun run dev starts it.",
    icon: "rocket_launch",
    tone: "var(--sky)",
    covers: [],
  },
  {
    key: "dev",
    number: "10",
    tag: "Dev server",
    title: "Starts fast, then faster",
    benefit: "Lusia keeps compiled files and packages, so the next start reuses them.",
    icon: "speed",
    tone: "var(--mint)",
    covers: [],
  },
];

// The code shown on the Home features. The test compiles each .lusia snippet, so the features never show broken code.
// Each feature shows the real source of the demo beside it, so the code always matches.
export const featureSources = {
  motion: { file: "MotionDemo.lusia", code: motionSource },
  scroll: { file: "ScrollDemo.lusia", code: scrollSource },
  updates: { file: "UpdateDemo.lusia", code: updateSource },
  flow: { file: "FlowDemo.lusia", code: flowSource },
  tree: { file: "TreeNode.lusia", code: treeSource },
  scoped: { file: "ScopedDemo.lusia", code: scopedSource },
  loading: { file: "LoadingDemo.lusia", code: loadingSource },
  portal: { file: "PortalDemo.lusia", code: portalSource },
  start: { file: "TerminalMock.lusia", code: terminalSource },
  dev: { file: "DevStartDemo.lusia", code: devStartSource },
};
