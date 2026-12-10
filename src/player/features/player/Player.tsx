import React, { useEffect, useRef } from "react";

import Paper from "@mui/material/Paper";
import LinearProgress from "@mui/material/LinearProgress";

import { SoundboardPlayer } from "./SoundboardPlayer";
import { PlaylistPlayer } from "./PlaylistPlayer";
import { PlayerControls, useNowPlaying } from "./playerControls";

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
    <Paper
      ref={barRef}
      square
      elevation={8}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        display: "flex",
        flexDirection: "column",
        px: 2,
        py: 1,
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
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
            bgcolor: "rgba(187, 153, 255, 0.15)",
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
    </Paper>
  );
}
