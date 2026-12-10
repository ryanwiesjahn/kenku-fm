import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { defaultPlaylistTransition } from "../../../types/player";

export type ConnectionStatus = "disconnected" | "connecting" | "ready";
export type StreamingMode = "lowLatency" | "performance";

export interface SettingsState {
  discordToken: string;
  urlBarEnabled: boolean;
  remoteEnabled: boolean;
  remoteAddress: string;
  remotePort: string;
  externalInputsEnabled: boolean;
  multipleInputsEnabled: boolean;
  multipleOutputsEnabled: boolean;
  streamingMode: StreamingMode;
  /** Seconds to fade between playlist tracks */
  fadeDuration: number;
  /** Percent of the fade out and fade in that overlap */
  crossfade: number;
  /** Fade the new track in on a track change, or only fade the old one out */
  fadeInNewTrack: boolean;
  fadeOnManualChange: boolean;
  fadeOnNaturalChange: boolean;
  fadeOnPause: boolean;
}

const initialState: SettingsState = {
  discordToken: "",
  urlBarEnabled: true,
  remoteEnabled: false,
  remoteAddress: "127.0.0.1",
  remotePort: "3333",
  externalInputsEnabled: false,
  multipleInputsEnabled: false,
  multipleOutputsEnabled: false,
  streamingMode: "performance",
  fadeDuration: defaultPlaylistTransition.fadeDuration,
  crossfade: defaultPlaylistTransition.crossfade,
  fadeInNewTrack: defaultPlaylistTransition.fadeInNewTrack,
  fadeOnManualChange: defaultPlaylistTransition.fadeOnManualChange,
  fadeOnNaturalChange: defaultPlaylistTransition.fadeOnNaturalChange,
  fadeOnPause: defaultPlaylistTransition.fadeOnPause,
};

export const connectionSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    setDiscordToken: (state, action: PayloadAction<string>) => {
      state.discordToken = action.payload;
    },
    setURLBarEnabled: (state, action: PayloadAction<boolean>) => {
      state.urlBarEnabled = action.payload;
    },
    setRemoteEnabled: (state, action: PayloadAction<boolean>) => {
      state.remoteEnabled = action.payload;
    },
    setRemoteAddress: (state, action: PayloadAction<string>) => {
      state.remoteAddress = action.payload;
    },
    setRemotePort: (state, action: PayloadAction<string>) => {
      state.remotePort = action.payload;
    },
    setExternalInputsEnabled: (state, action: PayloadAction<boolean>) => {
      state.externalInputsEnabled = action.payload;
    },
    setMultipleInputsEnabled: (state, action: PayloadAction<boolean>) => {
      state.multipleInputsEnabled = action.payload;
    },
    setMultipleOutputsEnabled: (state, action: PayloadAction<boolean>) => {
      state.multipleOutputsEnabled = action.payload;
    },
    setStreamingMode: (state, action: PayloadAction<StreamingMode>) => {
      state.streamingMode = action.payload;
    },
    setFadeDuration: (state, action: PayloadAction<number>) => {
      state.fadeDuration = action.payload;
    },
    setCrossfade: (state, action: PayloadAction<number>) => {
      state.crossfade = action.payload;
    },
    setFadeInNewTrack: (state, action: PayloadAction<boolean>) => {
      state.fadeInNewTrack = action.payload;
    },
    setFadeOnManualChange: (state, action: PayloadAction<boolean>) => {
      state.fadeOnManualChange = action.payload;
    },
    setFadeOnNaturalChange: (state, action: PayloadAction<boolean>) => {
      state.fadeOnNaturalChange = action.payload;
    },
    setFadeOnPause: (state, action: PayloadAction<boolean>) => {
      state.fadeOnPause = action.payload;
    },
  },
});

export const {
  setDiscordToken,
  setURLBarEnabled,
  setRemoteEnabled,
  setRemoteAddress,
  setRemotePort,
  setExternalInputsEnabled,
  setMultipleInputsEnabled,
  setMultipleOutputsEnabled,
  setStreamingMode,
  setFadeDuration,
  setCrossfade,
  setFadeInNewTrack,
  setFadeOnManualChange,
  setFadeOnNaturalChange,
  setFadeOnPause,
} = connectionSlice.actions;

export default connectionSlice.reducer;
