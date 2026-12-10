import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RootState } from "../../app/store";
import { setStatus } from "../connection/connectionSlice";

/**
 * What the saved settings start when the app opens, and keep in step after:
 * the Discord bot, the remote, audio capture and the playlist fades.
 */
export function useSettingsEffects() {
  const dispatch = useDispatch();
  const settings = useSelector((state: RootState) => state.settings);

  useEffect(() => {
    if (settings.discordToken) {
      dispatch(setStatus("connecting"));
      window.kenku.connect(settings.discordToken);
    }
    if (settings.remoteEnabled) {
      window.kenku.playerStartRemote(
        settings.remoteAddress,
        settings.remotePort,
      );
    }
    window.kenku.startAudioCapture(settings.streamingMode);
    return () => {
      window.kenku.disconnect();
    };
  }, []);

  useEffect(() => {
    window.kenku.on("DISCORD_READY", () => {
      dispatch(setStatus("ready"));
    });
    window.kenku.on("DISCORD_DISCONNECTED", () => {
      dispatch(setStatus("disconnected"));
    });
    return () => {
      window.kenku.removeAllListeners("DISCORD_READY");
      window.kenku.removeAllListeners("DISCORD_DISCONNECTED");
    };
  }, [dispatch]);

  useEffect(() => {
    window.kenku.playerSetTransition({
      fadeDuration: settings.fadeDuration,
      crossfade: settings.crossfade,
      fadeInNewTrack: settings.fadeInNewTrack,
      fadeOnManualChange: settings.fadeOnManualChange,
      fadeOnNaturalChange: settings.fadeOnNaturalChange,
      fadeOnPause: settings.fadeOnPause,
    });
  }, [
    settings.fadeDuration,
    settings.crossfade,
    settings.fadeInNewTrack,
    settings.fadeOnManualChange,
    settings.fadeOnNaturalChange,
    settings.fadeOnPause,
  ]);
}
