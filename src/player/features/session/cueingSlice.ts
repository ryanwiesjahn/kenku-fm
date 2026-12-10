import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { CueSource, sourceKey } from "./sessionsSlice";

/** A cue armed for GO, with what the GO button needs to show */
export interface StandbyCue {
  /** sourceKey of what it plays */
  key: string;
  /** "Q5" */
  number: string;
  title: string;
  source: CueSource;
}

/** One format for a standby cue, wherever it's built */
export function toStandby(number: string, title: string, source: CueSource): StandbyCue {
  return { key: sourceKey(source), number, title, source };
}

/** Live calling state: never persisted, a new run starts clean */
export interface CueingState {
  standby?: StandbyCue;
  /** sourceKeys fired during this run, so the list can mark them played */
  fired: string[];
  /** The visible running order, published by the list on screen, for the playhead and arrow keys */
  order: StandbyCue[];
}

const initialState: CueingState = { fired: [], order: [] };

export const cueingSlice = createSlice({
  name: "cueing",
  initialState,
  reducers: {
    setStandby: (state, action: PayloadAction<StandbyCue | undefined>) => {
      state.standby = action.payload;
    },
    markFired: (state, action: PayloadAction<CueSource>) => {
      const key = sourceKey(action.payload);
      state.fired = [...state.fired.filter((k) => k !== key), key];
      const index = state.order.findIndex((cue) => cue.key === key);
      if (index >= 0) {
        // The playhead moves on to the next cue in the running order
        state.standby = state.order[index + 1];
      } else if (state.standby?.key === key) {
        state.standby = undefined;
      }
    },
    setOrder: (state, action: PayloadAction<StandbyCue[]>) => {
      state.order = action.payload;
    },
  },
});

export const { setStandby, markFired, setOrder } = cueingSlice.actions;

export default cueingSlice.reducer;
