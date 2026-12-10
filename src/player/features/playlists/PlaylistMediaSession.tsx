import React, { useEffect } from "react";

import { PlayerControls, useNowPlaying } from "../player/playerControls";

type PlaylistMediaSessionProps = {
  controls: PlayerControls;
};

export function PlaylistMediaSession({ controls }: PlaylistMediaSessionProps) {
  const nowPlaying = useNowPlaying();

  // Handle media session actions
  useEffect(() => {
    navigator.mediaSession.setActionHandler("play", () => {
      controls.setPlaying(true);
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      controls.setPlaying(false);
    });
    navigator.mediaSession.setActionHandler("stop", () => {
      controls.stop();
    });
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") {
        controls.seek(details.seekTime);
      }
    });
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      controls.previous();
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      controls.next();
    });
  }, [controls]);

  // Update media session metadata with current track
  const { hasTrack, title, subtitle, artwork, source } = nowPlaying;
  useEffect(() => {
    if (hasTrack && title) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: source === "spotify" ? subtitle : undefined,
        album: source === "kenku" ? subtitle : undefined,
        artwork: artwork ? [{ src: artwork }] : [],
      });
    } else {
      navigator.mediaSession.metadata = null;
    }
  }, [hasTrack, title, subtitle, artwork, source]);

  // Update media session playback state
  useEffect(() => {
    navigator.mediaSession.playbackState = nowPlaying.playing
      ? "playing"
      : "paused";
  }, [nowPlaying.playing]);

  return <></>;
}
