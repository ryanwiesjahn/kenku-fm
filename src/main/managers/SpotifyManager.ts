import { ipcMain } from "electron";

import type { SpotifyFolders } from "../../types/spotify";
import { spotifyAuthorize, SpotifyTokens } from "./spotifyOAuth";
import { fetchSpotifyRootlist, SpotifyRootlistError } from "./spotifyRootlist";

// Spotify only accepts loopback IP literals (not "localhost") for http redirect
// URIs, and the URI must match the one registered on the Spotify app exactly,
// so the port is fixed.
const REDIRECT_PORT = 43827;
export const SPOTIFY_REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`;

const SCOPES = [
  // Required by the Web Playback SDK
  "streaming",
  "user-read-email",
  "user-read-private",
  // Starting playback on the SDK device
  "user-read-playback-state",
  "user-modify-playback-state",
  // Listing the user's playlists
  "playlist-read-private",
  "playlist-read-collaborative",
];

/**
 * The Web API has no playlist folders, so folders come from the private API
 * Spotify's own apps use, which only accepts tokens issued to those apps. This
 * is the Spotify desktop app's client id and a redirect URI registered for it
 * (the same ones librespot based clients use). It's a separate, opt-in login
 * used for nothing but reading the folders.
 */
const FOLDERS_CLIENT_ID = "65b708073fc0480ea92a077233ca87bd";
const FOLDERS_REDIRECT_URI = "http://127.0.0.1:8989/login";
const FOLDERS_SCOPES = [
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-library-read",
  "user-read-private",
];

/**
 * Handles Spotify logins for the Kenku Player. Tokens stay in the main
 * process; the player asks for a fresh access token whenever the Web Playback
 * SDK or a Web API call needs one.
 */
export class SpotifyManager {
  private player = new SpotifyTokens("spotify");
  private folders = new SpotifyTokens("spotifyFolders");

  constructor() {
    ipcMain.handle("SPOTIFY_LOGIN", this._handleLogin);
    ipcMain.handle("SPOTIFY_LOGOUT", this._handleLogout);
    ipcMain.handle("SPOTIFY_GET_ACCESS_TOKEN", this.player.getAccessToken);
    ipcMain.handle("SPOTIFY_FOLDERS_LOGIN", this._handleFoldersLogin);
    ipcMain.handle("SPOTIFY_FOLDERS_LOGOUT", this._handleFoldersLogout);
    ipcMain.handle("SPOTIFY_FOLDERS_GET", this._handleFoldersGet);
    ipcMain.on("SPOTIFY_GET_CLIENT_ID", this._handleGetClientId);
    ipcMain.on("SPOTIFY_GET_REDIRECT_URI", this._handleGetRedirectUri);
  }

  destroy() {
    ipcMain.removeHandler("SPOTIFY_LOGIN");
    ipcMain.removeHandler("SPOTIFY_LOGOUT");
    ipcMain.removeHandler("SPOTIFY_GET_ACCESS_TOKEN");
    ipcMain.removeHandler("SPOTIFY_FOLDERS_LOGIN");
    ipcMain.removeHandler("SPOTIFY_FOLDERS_LOGOUT");
    ipcMain.removeHandler("SPOTIFY_FOLDERS_GET");
    ipcMain.off("SPOTIFY_GET_CLIENT_ID", this._handleGetClientId);
    ipcMain.off("SPOTIFY_GET_REDIRECT_URI", this._handleGetRedirectUri);
  }

  _handleGetClientId = (event: Electron.IpcMainEvent) => {
    event.returnValue =
      this.player.stored.clientId || process.env.SPOTIFY_CLIENT_ID || "";
  };

  _handleGetRedirectUri = (event: Electron.IpcMainEvent) => {
    event.returnValue = SPOTIFY_REDIRECT_URI;
  };

  _handleLogin = async (_: Electron.IpcMainInvokeEvent, clientId: string) => {
    const tokens = await spotifyAuthorize({
      clientId,
      redirectUri: SPOTIFY_REDIRECT_URI,
      scopes: SCOPES,
      title: "Log in to Spotify",
    });
    this.player.save(clientId, tokens);
  };

  _handleLogout = async () => {
    this.player.clear();
    // Folders belong to the account being logged out of
    this.folders.clear();
  };

  _handleFoldersLogin = async () => {
    const tokens = await spotifyAuthorize({
      clientId: FOLDERS_CLIENT_ID,
      redirectUri: FOLDERS_REDIRECT_URI,
      scopes: FOLDERS_SCOPES,
      title: "Show Spotify folders",
    });
    // Don't call the Web API with this token: every tool that borrows the
    // desktop client ID shares its rate limit there, so it's nearly always
    // 429. The folders are read from Spotify's own servers instead.
    this.folders.save(FOLDERS_CLIENT_ID, tokens);
  };

  _handleFoldersLogout = async () => {
    this.folders.clear();
  };

  /**
   * The folders of the account playing music, as `userId` from the player's
   * login. Resolves to null when folders aren't set up.
   */
  _handleFoldersGet = async (
    _: Electron.IpcMainInvokeEvent,
    userId: string
  ): Promise<SpotifyFolders | null> => {
    const token = await this.folders.getAccessToken();
    if (!token) {
      return null;
    }
    try {
      return { status: "ok", tree: await fetchSpotifyRootlist(token, userId) };
    } catch (e) {
      // Another account's folders are private to it
      if (
        e instanceof SpotifyRootlistError &&
        (e.status === 403 || e.status === 404)
      ) {
        return { status: "wrong-account" };
      }
      throw e;
    }
  };
}
