import { keyframes } from "@mui/material/styles";

const ring = keyframes`
  0%, 100% { box-shadow: 0 0 0 2px rgba(187, 153, 255, 0.95); }
  50% { box-shadow: 0 0 0 2px rgba(187, 153, 255, 0.35); }
`;

/**
 * Marks the playlist or song the player is switching to: a pulsing ring in
 * the accent colour, steady when motion is reduced.
 */
export const incomingRingSx = {
  boxShadow: "0 0 0 2px rgba(187, 153, 255, 0.95)",
  animation: `${ring} 1.2s ease-in-out infinite`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;

const enter = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
`;

/** A short slide up for text that just changed */
export const enterSx = {
  animation: `${enter} 240ms cubic-bezier(0.16, 1, 0.3, 1)`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;
