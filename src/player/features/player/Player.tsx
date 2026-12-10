import React from "react";

import Paper from "@mui/material/Paper";
import Container from "@mui/material/Container";
import LinearProgress from "@mui/material/LinearProgress";

import { SoundboardPlayer } from "./SoundboardPlayer";
import { PlaylistPlayer } from "./PlaylistPlayer";
import { PlayerControls, useNowPlaying } from "./playerControls";

type PlayerProps = {
  controls: PlayerControls;
  onSoundboardStop: (id: string) => void;
};

export function Player({ controls, onSoundboardStop }: PlayerProps) {
  const { incoming } = useNowPlaying();
  return (
    <Container
      sx={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
      }}
      maxWidth="md"
    >
      <Paper
        elevation={8}
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          p: 2,
          position: "relative",
        }}
      >
        {incoming && (
          // Runs along the top edge until the new audio starts
          <LinearProgress
            aria-hidden
            sx={{
              position: "absolute",
              top: 0,
              left: 24,
              right: 24,
              height: 2,
              borderRadius: 1,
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
    </Container>
  );
}
