import React, { useEffect, useRef } from "react";

import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";

import { SoundboardPlayer } from "./SoundboardPlayer";
import { minWidthForLargeContext, PlaylistPlayer } from "./PlaylistPlayer";
import { PlayerControls, useNowPlaying } from "./playerControls";
import { bottomBarHeight, ink, lamp } from "../../../renderer/app/tokens";

type PlayerProps = {
  controls: PlayerControls;
  onSoundboardStop: (id: string) => void;
};

/** Publishes the bar's height so pages can scroll their content clear of it */
function useBarHeightVariable(ref: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty(
        "--player-bar-height",
        `${element.getBoundingClientRect().height}px`,
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--player-bar-height");
    };
  }, [ref]);
}

export function Player({ controls, onSoundboardStop }: PlayerProps) {
  const { incoming } = useNowPlaying();
  const barRef = useRef<HTMLDivElement>(null);
  useBarHeightVariable(barRef);

  return (
    <Box
      ref={barRef}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        boxSizing: "border-box",
        minHeight: bottomBarHeight,
        px: { xs: 2, md: 3.5 },
        py: 1,
        // On one row the content is centred in the fixed height, so padding
        // would only push the bar a pixel past the sidebar's output picker
        [`@media (min-width: ${minWidthForLargeContext}px)`]: { py: 0 },
        bgcolor: ink.panel,
        borderTop: `1px solid ${ink.rule}`,
      }}
    >
      {incoming && (
        // Runs along the top edge until the new audio starts
        <LinearProgress
          aria-hidden
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 2,
            bgcolor: lamp.startWash,
            "& .MuiLinearProgress-bar": { bgcolor: lamp.start },
            "@media (prefers-reduced-motion: reduce)": {
              "& .MuiLinearProgress-bar1Indeterminate": {
                animation: "none",
                left: 0,
                right: 0,
              },
              "& .MuiLinearProgress-bar2Indeterminate": { display: "none" },
            },
          }}
        />
      )}
      <SoundboardPlayer onSoundboardStop={onSoundboardStop} />
      <PlaylistPlayer controls={controls} />
    </Box>
  );
}
