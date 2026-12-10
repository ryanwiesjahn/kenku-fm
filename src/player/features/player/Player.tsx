import React from "react";

import Paper from "@mui/material/Paper";
import Container from "@mui/material/Container";

import { SoundboardPlayer } from "./SoundboardPlayer";
import { PlaylistPlayer } from "./PlaylistPlayer";
import { PlayerControls } from "./playerControls";

type PlayerProps = {
  controls: PlayerControls;
  onSoundboardStop: (id: string) => void;
};

export function Player({ controls, onSoundboardStop }: PlayerProps) {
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
        }}
      >
        <SoundboardPlayer onSoundboardStop={onSoundboardStop} />
        <PlaylistPlayer controls={controls} />
      </Paper>
    </Container>
  );
}
