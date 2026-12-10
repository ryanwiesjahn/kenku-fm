import React from "react";

import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { easeOut, lamp } from "../../../renderer/app/tokens";
import { CueState } from "./CueProvider";

const going = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

const COLORS: Record<CueState, string> = {
  incoming: lamp.go,
  live: lamp.go,
  paused: lamp.go,
  standby: lamp.standby,
  played: lamp.off,
  idle: lamp.off,
};

/**
 * A cue light: amber on standby, green when GO, pulsing while the audio is
 * still starting (steady when motion is reduced), hollow while paused.
 */
export function Lamp({ state, size = 12 }: { state: CueState; size?: number }) {
  const color = COLORS[state];
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
        bgcolor: state === "paused" ? "transparent" : color,
        border: `2px solid ${color}`,
        transition: `background-color 180ms ${easeOut}, border-color 180ms ${easeOut}`,
        ...(state === "incoming" && {
          animation: `${going} 0.9s ease-in-out infinite`,
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }),
      }}
    />
  );
}

export const STATE_LABEL: Record<CueState, string> = {
  incoming: "Going…",
  live: "Live",
  paused: "Paused",
  standby: "Standby",
  played: "Called",
  idle: "",
};

export const STATE_COLOR: Partial<Record<CueState, string>> = {
  incoming: lamp.go,
  live: lamp.go,
  paused: lamp.go,
  standby: lamp.standby,
};
