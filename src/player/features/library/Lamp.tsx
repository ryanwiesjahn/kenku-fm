import React from "react";

import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { easeOut, lamp } from "../../../renderer/app/tokens";
import { PlayState } from "./PlayProvider";

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

export const STATE_COLOR: Record<PlayState, string> = {
  incoming: lamp.start,
  live: lamp.go,
  paused: lamp.go,
  previous: lamp.standby,
  idle: lamp.off,
};

export const STATE_WASH: Partial<Record<PlayState, string>> = {
  incoming: lamp.startWash,
  live: lamp.goWash,
  paused: lamp.goWash,
  previous: lamp.standbyWash,
};

export const STATE_WASH_HIGH: Partial<Record<PlayState, string>> = {
  incoming: lamp.startWashHigh,
  live: lamp.goWashHigh,
  paused: lamp.goWashHigh,
  previous: lamp.standbyWashHigh,
};

export const STATE_LABEL: Record<PlayState, string> = {
  incoming: "Starting",
  live: "Live",
  paused: "Paused",
  previous: "Previous",
  idle: "",
};

/**
 * A playlist's light: cyan pulsing while it starts (steady when motion is
 * reduced), green live, hollow green paused, amber for where Back returns.
 */
export function Lamp({
  state,
  size = 12,
  hidden,
}: {
  state: PlayState;
  size?: number;
  /** Keep the space but show nothing, so titles stay lined up */
  hidden?: boolean;
}) {
  const color = STATE_COLOR[state];
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
        visibility: hidden ? "hidden" : undefined,
        bgcolor: state === "paused" ? "transparent" : color,
        border: `${size < 10 ? 1.5 : 2}px solid ${color}`,
        transition: `background-color 180ms ${easeOut}, border-color 180ms ${easeOut}`,
        ...(state === "incoming" && {
          animation: `${pulse} 0.9s ease-in-out infinite`,
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }),
      }}
    />
  );
}

/** The folder's state from what's inside it: starting or live first, then previous */
export function folderState(
  keys: string[],
  stateOf: (key: string) => PlayState,
): PlayState {
  let found: PlayState = "idle";
  for (const key of keys) {
    const state = stateOf(key);
    if (state === "incoming" || state === "live" || state === "paused")
      return state;
    if (state === "previous") found = state;
  }
  return found;
}
