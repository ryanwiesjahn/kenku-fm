import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { PlaySource, sourceKey } from "../library/source";

/**
 * Setlists from the cue-list home. The home is now the library, but they stay
 * in the persisted store so nothing saved is lost.
 */
export type CueSource = PlaySource;
export { sourceKey };

export interface Cue {
  id: string;
  source: CueSource;
  /** The GM's own note, e.g. "when the wyrm wakes" */
  note?: string;
}

export interface Setlist {
  id: string;
  title: string;
  cues: string[];
}

/** The automatic list of every playlist, for sessions nobody prepped */
export const LIBRARY_SETLIST = "library";

export interface SessionsState {
  setlists: {
    byId: Record<string, Setlist>;
    allIds: string[];
  };
  cues: Record<string, Cue>;
  /** A setlist id, or LIBRARY_SETLIST */
  activeSetlistId: string;
  /** The soundboard shown in the effects rail */
  effectsSoundboardId?: string;
}

const initialState: SessionsState = {
  setlists: { byId: {}, allIds: [] },
  cues: {},
  activeSetlistId: LIBRARY_SETLIST,
};

export const sessionsSlice = createSlice({
  name: "sessions",
  initialState,
  reducers: {
    addSetlist: (state, action: PayloadAction<Setlist>) => {
      state.setlists.byId[action.payload.id] = action.payload;
      state.setlists.allIds.push(action.payload.id);
      state.activeSetlistId = action.payload.id;
    },
    renameSetlist: (
      state,
      action: PayloadAction<{ id: string; title: string }>
    ) => {
      const setlist = state.setlists.byId[action.payload.id];
      if (setlist) setlist.title = action.payload.title;
    },
    removeSetlist: (state, action: PayloadAction<string>) => {
      const setlist = state.setlists.byId[action.payload];
      if (!setlist) return;
      for (const cueId of setlist.cues) {
        delete state.cues[cueId];
      }
      delete state.setlists.byId[action.payload];
      state.setlists.allIds = state.setlists.allIds.filter(
        (id) => id !== action.payload
      );
      if (state.activeSetlistId === action.payload) {
        state.activeSetlistId = LIBRARY_SETLIST;
      }
    },
    selectSetlist: (state, action: PayloadAction<string>) => {
      state.activeSetlistId = action.payload;
    },
    addCue: (
      state,
      action: PayloadAction<{ setlistId: string; cue: Cue }>
    ) => {
      const setlist = state.setlists.byId[action.payload.setlistId];
      if (!setlist) return;
      state.cues[action.payload.cue.id] = action.payload.cue;
      setlist.cues.push(action.payload.cue.id);
    },
    removeCue: (
      state,
      action: PayloadAction<{ setlistId: string; cueId: string }>
    ) => {
      const setlist = state.setlists.byId[action.payload.setlistId];
      if (!setlist) return;
      setlist.cues = setlist.cues.filter((id) => id !== action.payload.cueId);
      delete state.cues[action.payload.cueId];
    },
    editCueNote: (
      state,
      action: PayloadAction<{ cueId: string; note: string }>
    ) => {
      const cue = state.cues[action.payload.cueId];
      if (cue) cue.note = action.payload.note.trim() || undefined;
    },
    moveCue: (
      state,
      action: PayloadAction<{ setlistId: string; from: number; to: number }>
    ) => {
      const setlist = state.setlists.byId[action.payload.setlistId];
      if (!setlist) return;
      const [moved] = setlist.cues.splice(action.payload.from, 1);
      setlist.cues.splice(action.payload.to, 0, moved);
    },
    selectEffectsSoundboard: (state, action: PayloadAction<string>) => {
      state.effectsSoundboardId = action.payload;
    },
  },
});

export const {
  addSetlist,
  renameSetlist,
  removeSetlist,
  selectSetlist,
  addCue,
  removeCue,
  editCueNote,
  moveCue,
  selectEffectsSoundboard,
} = sessionsSlice.actions;

export default sessionsSlice.reducer;
