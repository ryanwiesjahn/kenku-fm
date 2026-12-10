import { createSlice } from "@reduxjs/toolkit";

import { selectTab } from "../features/tabs/tabsSlice";

export interface UIState {
  /** Settings covers the page area while open */
  settingsOpen: boolean;
}

const initialState: UIState = { settingsOpen: false };

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openSettings: (state) => {
      state.settingsOpen = true;
    },
    closeSettings: (state) => {
      state.settingsOpen = false;
    },
  },
  extraReducers: (builder) => {
    // Picking anything in the sidebar leaves settings for it
    builder.addCase(selectTab, (state) => {
      state.settingsOpen = false;
    });
  },
});

export const { openSettings, closeSettings } = uiSlice.actions;

export default uiSlice.reducer;
