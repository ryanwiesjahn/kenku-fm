/**
 * Colour and type tokens shared by the shell and Kenku Player. The ground is
 * the blue of a stage manager's running lights; the lamps carry cue state.
 */
export const ink = {
  /** Content ground */
  ground: "#0E1420",
  /** Sidebars, toolbars and the GO bar: a cooler, darker layer */
  panel: "#0A0F18",
  /** Rows, cards and inputs sitting on the ground */
  raised: "#141C2B",
  /** Hovered or selected controls */
  raisedHigh: "#1B2436",
  rule: "#222C3E",
  ruleStrong: "#2F3A50",
  text: "#E8ECF3",
  textSecondary: "#A9B3C7",
  textMuted: "#8D99B1",
} as const;

export const lamp = {
  /** Live, and the primary action */
  go: "#3DBE7A",
  goHover: "#52CC8B",
  goWash: "rgba(61, 190, 122, 0.12)",
  goWashHigh: "rgba(61, 190, 122, 0.18)",
  /** Armed and waiting for GO */
  standby: "#F2B134",
  standbyWash: "rgba(242, 177, 52, 0.12)",
  /** Stop and errors */
  stop: "#F0656A",
  /** An unlit lamp */
  off: "#2A3448",
} as const;

/** Focus rings and text selection: the running light itself */
export const runningLight = "#8FB0FF";

export const fontFamily = {
  ui: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  display: 'Archivo, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
} as const;

/** Short expo-out for every state change */
export const easeOut = "cubic-bezier(0.16, 1, 0.3, 1)";
