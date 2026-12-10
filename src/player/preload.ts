import { contextBridge, ipcRenderer, webUtils } from "electron";
import {
  PlaylistPlaybackReply,
  PlaylistsReply,
  PlaylistTransition,
  SoundboardPlaybackReply,
  SoundboardsReply,
} from "../types/player";
import { SpotifyFolders } from "../types/spotify";

type Channel =
  | "PLAYER_REMOTE_PLAYLIST_GET_ALL_REQUEST"
  | "PLAYER_REMOTE_PLAYLIST_PLAY"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REQUEST"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PLAY"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PAUSE"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_MUTE"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_VOLUME"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_SEEK"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_NEXT"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PREVIOUS"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REPEAT"
  | "PLAYER_REMOTE_PLAYLIST_PLAYBACK_SHUFFLE"
  | "PLAYER_REMOTE_SOUNDBOARD_GET_ALL_REQUEST"
  | "PLAYER_REMOTE_SOUNDBOARD_PLAY"
  | "PLAYER_REMOTE_SOUNDBOARD_STOP"
  | "PLAYER_REMOTE_SOUNDBOARD_PLAYBACK_REQUEST"
  | "PLAYER_TRANSITION"
  | "PLAYER_NAVIGATE";

const validChannels: Channel[] = [
  "PLAYER_REMOTE_PLAYLIST_GET_ALL_REQUEST",
  "PLAYER_REMOTE_PLAYLIST_PLAY",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REQUEST",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PLAY",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PAUSE",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_MUTE",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_VOLUME",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_SEEK",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_NEXT",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PREVIOUS",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REPEAT",
  "PLAYER_REMOTE_PLAYLIST_PLAYBACK_SHUFFLE",
  "PLAYER_REMOTE_SOUNDBOARD_GET_ALL_REQUEST",
  "PLAYER_REMOTE_SOUNDBOARD_PLAY",
  "PLAYER_REMOTE_SOUNDBOARD_STOP",
  "PLAYER_REMOTE_SOUNDBOARD_PLAYBACK_REQUEST",
  "PLAYER_TRANSITION",
  "PLAYER_NAVIGATE",
];

const api = {
  on: (channel: Channel, callback: (...args: any[]) => any) => {
    if (validChannels.includes(channel)) {
      const newCallback = (_: any, ...args: any[]) => callback(args);
      ipcRenderer.on(channel, newCallback);
    }
  },
  removeAllListeners: (channel: Channel) => {
    if (validChannels.includes(channel)) {
      ipcRenderer.removeAllListeners(channel);
    }
  },
  playlistPlaybackReply: (playback: PlaylistPlaybackReply) => {
    ipcRenderer.send("PLAYER_REMOTE_PLAYLIST_PLAYBACK_REPLY", playback);
  },
  soundboardPlaybackReply: (playback: SoundboardPlaybackReply) => {
    ipcRenderer.send("PLAYER_REMOTE_SOUNDBOARD_PLAYBACK_REPLY", playback);
  },
  playlistGetAllReply: (playlists: PlaylistsReply) => {
    ipcRenderer.send("PLAYER_REMOTE_PLAYLIST_GET_ALL_REPLY", playlists);
  },
  soundboardGetAllReply: (soundboards: SoundboardsReply) => {
    ipcRenderer.send("PLAYER_REMOTE_SOUNDBOARD_GET_ALL_REPLY", soundboards);
  },
  /** Tells the shell which page is showing, so its sidebar can mark it */
  setLocation: (path: string) => {
    ipcRenderer.send("PLAYER_LOCATION", path);
  },
  getTransition: (): PlaylistTransition => {
    return ipcRenderer.sendSync("PLAYER_GET_TRANSITION");
  },
  getPathForFile: (file: File) => {
    return webUtils.getPathForFile(file);
  },
  spotifyGetClientId: (): string => {
    return ipcRenderer.sendSync("SPOTIFY_GET_CLIENT_ID");
  },
  spotifyGetRedirectUri: (): string => {
    return ipcRenderer.sendSync("SPOTIFY_GET_REDIRECT_URI");
  },
  spotifyLogin: (clientId: string): Promise<void> => {
    return ipcRenderer.invoke("SPOTIFY_LOGIN", clientId);
  },
  spotifyLogout: (): Promise<void> => {
    return ipcRenderer.invoke("SPOTIFY_LOGOUT");
  },
  /** Resolves to null when the user isn't logged in */
  spotifyGetAccessToken: (): Promise<string | null> => {
    return ipcRenderer.invoke("SPOTIFY_GET_ACCESS_TOKEN");
  },
  /** Opt-in login used only to read playlist folders */
  spotifyFoldersLogin: (): Promise<void> => {
    return ipcRenderer.invoke("SPOTIFY_FOLDERS_LOGIN");
  },
  spotifyFoldersLogout: (): Promise<void> => {
    return ipcRenderer.invoke("SPOTIFY_FOLDERS_LOGOUT");
  },
  /**
   * Folders of the given Spotify account (the one playing music).
   * Resolves to null when folders aren't set up.
   */
  spotifyFoldersGet: (userId: string): Promise<SpotifyFolders | null> => {
    return ipcRenderer.invoke("SPOTIFY_FOLDERS_GET", userId);
  },
};

declare global {
  interface Window {
    player: typeof api;
  }
}

contextBridge.exposeInMainWorld("player", api);
