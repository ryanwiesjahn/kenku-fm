import React, { useCallback, useState } from "react";

import styled from "@mui/material/styles/styled";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

import { Routes, Route } from "react-router-dom";

import { Player } from "../features/player/Player";
import { usePlayerControls } from "../features/player/playerControls";
import { usePlaylistPlayback } from "../features/playlists/usePlaylistPlayback";
import { PlaylistMediaSession } from "../features/playlists/PlaylistMediaSession";
import { PlaylistRemote } from "../features/playlists/PlaylistRemote";
import { PlaylistPlaybackSync } from "../features/playlists/PlaylistPlaybackSync";
import { PlaylistTransitionSync } from "../features/playlists/PlaylistTransitionSync";
import { Playlists } from "../features/playlists/Playlists";
import { Playlist } from "../features/playlists/Playlist";

import "../../renderer/app/App.css";
import { Session } from "../features/session/Session";
import { CueProvider } from "../features/session/CueProvider";
import { Soundboards } from "../features/soundboards/Soundboards";
import { Soundboard } from "../features/soundboards/Soundboard";
import { useSoundboardPlayback } from "../features/soundboards/useSoundboardPlayback";
import { SoundboardRemote } from "../features/soundboards/SoundboardRemote";
import { SoundboardPlaybackSync } from "../features/soundboards/SoundboardPlaybackSync";
import { SpotifyProvider } from "../features/spotify/SpotifyProvider";
import { Spotify } from "../features/spotify/Spotify";

const WallPaper = styled("div")({
  position: "fixed",
  width: "100%",
  height: "100%",
  top: 0,
  left: 0,
  overflow: "hidden",
  background: "#0E1420",
  zIndex: -1,
});

export function App() {
  const [errorMessage, setErrorMessage] = useState<string>();

  const handleError = useCallback((message: string) => {
    setErrorMessage(message);
  }, []);

  return (
    <SpotifyProvider onError={handleError}>
      <AppContent onError={handleError} />
      <Snackbar
        open={Boolean(errorMessage)}
        autoHideDuration={4000}
        onClose={() => setErrorMessage(undefined)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="error">{errorMessage}</Alert>
      </Snackbar>
    </SpotifyProvider>
  );
}

function AppContent({ onError }: { onError: (message: string) => void }) {
  const playlist = usePlaylistPlayback(onError);
  const soundboard = useSoundboardPlayback(onError);
  // The player bar, media keys and remote act on Kenku or Spotify,
  // whichever was started last
  const controls = usePlayerControls(playlist);

  return (
    <CueProvider onPlayTrack={playlist.play} onError={onError}>
      <WallPaper />
      <Routes>
        <Route
          path="/"
          element={
            <Session onPlaySound={soundboard.play} onStopSound={soundboard.stop} />
          }
        />
        <Route
          path="playlists"
          element={<Playlists onPlay={playlist.play} />}
        />
        <Route
          path="playlists/:playlistId"
          element={<Playlist onPlay={playlist.play} />}
        />
        <Route path="spotify/*" element={<Spotify onError={onError} />} />
        <Route
          path="soundboards"
          element={<Soundboards onPlay={soundboard.play} />}
        />
        <Route
          path="soundboards/:soundboardId"
          element={
            <Soundboard onPlay={soundboard.play} onStop={soundboard.stop} />
          }
        />
      </Routes>
      <Player controls={controls} onSoundboardStop={soundboard.stop} />
      <PlaylistMediaSession controls={controls} />
      <PlaylistRemote onPlay={playlist.play} controls={controls} />
      <PlaylistPlaybackSync
        onMute={playlist.mute}
        onPauseResume={playlist.pauseResume}
        onVolume={playlist.volume}
      />
      <PlaylistTransitionSync />
      <SoundboardRemote onPlay={soundboard.play} onStop={soundboard.stop} />
      <SoundboardPlaybackSync onSync={soundboard.sync} />
    </CueProvider>
  );
}
