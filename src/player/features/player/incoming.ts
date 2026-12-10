import { keyframes } from "@mui/material/styles";

import { easeOut, lamp } from "../../../renderer/app/tokens";

const ring = keyframes`
  0%, 100% { outline-color: ${lamp.start}; }
  50% { outline-color: rgba(92, 203, 230, 0.3); }
`;

/**
 * Marks the playlist, song or cue the player is switching to: an outline in
 * the starting cyan that pulses until audio starts, steady when motion is reduced.
 */
export const incomingRingSx = {
  outline: `2px solid ${lamp.start}`,
  outlineOffset: 0,
  animation: `${ring} 1.2s ease-in-out infinite`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;

const enter = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
`;

/** A short slide up for text that just changed */
export const enterSx = {
  animation: `${enter} 240ms ${easeOut}`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;
