import { combineReducers, configureStore } from "@reduxjs/toolkit";
import connectionReducer from "../features/connection/connectionSlice";
import outputReducer from "../features/output/outputSlice";
import settingsReducer from "../features/settings/settingsSlice";
import bookmarksReducer from "../features/bookmarks/bookmarksSlice";
import tabsReducer from "../features/tabs/tabsSlice";
import playerReducer from "../features/player/playerSlice";
import inputReducer from "../features/input/inputSlice";
import uiReducer from "./uiSlice";

import {
  persistStore,
  persistReducer,
  createMigrate,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from "redux-persist";
import storage from "redux-persist/lib/storage";

import { defaultPlaylistTransition } from "../../types/player";

const rootReducer = combineReducers({
  connection: connectionReducer,
  output: outputReducer,
  settings: settingsReducer,
  bookmarks: bookmarksReducer,
  tabs: tabsReducer,
  player: playerReducer,
  input: inputReducer,
  ui: uiReducer,
});

const migrations: any = {
  2: (state: RootState): RootState => {
    return {
      ...state,
      settings: {
        ...state.settings,
        urlBarEnabled: true,
        remoteEnabled: false,
        remoteAddress: "127.0.0.1",
        remotePort: "3333",
        externalInputsEnabled: false,
        multipleInputsEnabled: false,
        multipleOutputsEnabled: false,
      },
    };
  },
  // v1.1 - Add performance mode
  3: (state: RootState): RootState => {
    return {
      ...state,
      settings: {
        ...state.settings,
        streamingMode: "performance",
      },
    };
  },
  // Add playlist transition settings
  5: (state: RootState): RootState => {
    return {
      ...state,
      settings: {
        ...state.settings,
        fadeDuration: defaultPlaylistTransition.fadeDuration,
        crossfade: defaultPlaylistTransition.crossfade,
      },
    };
  },
  // Add per situation fade toggles
  6: (state: RootState): RootState => {
    return {
      ...state,
      settings: {
        ...state.settings,
        fadeOnManualChange: defaultPlaylistTransition.fadeOnManualChange,
        fadeOnNaturalChange: defaultPlaylistTransition.fadeOnNaturalChange,
        fadeOnPause: defaultPlaylistTransition.fadeOnPause,
      },
    };
  },
  // Add the choice to only fade out on a track change
  7: (state: RootState): RootState => {
    return {
      ...state,
      settings: {
        ...state.settings,
        fadeInNewTrack: defaultPlaylistTransition.fadeInNewTrack,
      },
    };
  },
};

const persistConfig = {
  key: "root",
  version: 7,
  storage,
  whitelist: ["bookmarks", "settings"],
  migrate: createMigrate(migrations, { debug: false }),
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
