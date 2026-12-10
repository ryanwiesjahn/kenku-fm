import React, { useEffect } from "react";
import { useDispatch } from "react-redux";

import {
  defaultPlaylistTransition,
  PlaylistTransition,
} from "../../../types/player";
import { setTransition } from "./playlistPlaybackSlice";

// Keep the track transition in sync with the app settings,
// which live in the main window and are relayed by the main process
export function PlaylistTransitionSync() {
  const dispatch = useDispatch();

  useEffect(() => {
    // Fill in defaults so a missing or partial value never disables fading
    function update(transition?: Partial<PlaylistTransition>) {
      dispatch(setTransition({ ...defaultPlaylistTransition, ...transition }));
    }
    update(window.player.getTransition());
    window.player.on("PLAYER_TRANSITION", (args) => update(args[0]));
    return () => {
      window.player.removeAllListeners("PLAYER_TRANSITION");
    };
  }, [dispatch]);

  return <></>;
}
