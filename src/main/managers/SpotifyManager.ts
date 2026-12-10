import { BrowserWindow, ipcMain } from "electron";
import Store from "electron-store";
import http from "http";
import crypto from "crypto";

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

type SpotifyAuth = {
  clientId?: string;
  refreshToken?: string;
};

const store = new Store<{ spotify: SpotifyAuth }>();

function base64Url(buffer: Buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Handles Spotify OAuth (authorization code + PKCE) for the Kenku Player.
 * Tokens stay in the main process; the player asks for a fresh access token
 * whenever the Web Playback SDK or a Web API call needs one.
 */
export class SpotifyManager {
  private accessToken?: string;
  private accessTokenExpiresAt = 0;
  private refreshing?: Promise<string | null>;

  constructor() {
    ipcMain.handle("SPOTIFY_LOGIN", this._handleLogin);
    ipcMain.handle("SPOTIFY_LOGOUT", this._handleLogout);
    ipcMain.handle("SPOTIFY_GET_ACCESS_TOKEN", this._handleGetAccessToken);
    ipcMain.on("SPOTIFY_GET_CLIENT_ID", this._handleGetClientId);
    ipcMain.on("SPOTIFY_GET_REDIRECT_URI", this._handleGetRedirectUri);
  }

  destroy() {
    ipcMain.removeHandler("SPOTIFY_LOGIN");
    ipcMain.removeHandler("SPOTIFY_LOGOUT");
    ipcMain.removeHandler("SPOTIFY_GET_ACCESS_TOKEN");
    ipcMain.off("SPOTIFY_GET_CLIENT_ID", this._handleGetClientId);
    ipcMain.off("SPOTIFY_GET_REDIRECT_URI", this._handleGetRedirectUri);
  }

  _handleGetClientId = (event: Electron.IpcMainEvent) => {
    event.returnValue =
      store.get("spotify")?.clientId || process.env.SPOTIFY_CLIENT_ID || "";
  };

  _handleGetRedirectUri = (event: Electron.IpcMainEvent) => {
    event.returnValue = SPOTIFY_REDIRECT_URI;
  };

  _handleLogin = async (_: Electron.IpcMainInvokeEvent, clientId: string) => {
    const code_verifier = base64Url(crypto.randomBytes(64));
    const code_challenge = base64Url(
      crypto.createHash("sha256").update(code_verifier).digest()
    );
    const state = base64Url(crypto.randomBytes(16));

    const code = await this.authorize(clientId, code_challenge, state);

    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
        client_id: clientId,
        code_verifier,
      }),
    });
    if (!response.ok) {
      throw new Error(`Spotify token exchange failed: ${await response.text()}`);
    }
    const json = await response.json();
    this.setTokens(json);
    store.set("spotify", { clientId, refreshToken: json.refresh_token });
  };

  _handleLogout = async () => {
    const clientId = store.get("spotify")?.clientId;
    store.set("spotify", { clientId });
    this.accessToken = undefined;
    this.accessTokenExpiresAt = 0;
  };

  _handleGetAccessToken = async (): Promise<string | null> => {
    // Refresh a minute early so the SDK never gets a token about to expire
    if (this.accessToken && Date.now() < this.accessTokenExpiresAt - 60_000) {
      return this.accessToken;
    }
    if (!this.refreshing) {
      this.refreshing = this.refresh().finally(() => {
        this.refreshing = undefined;
      });
    }
    return this.refreshing;
  };

  private setTokens(json: { access_token: string; expires_in: number }) {
    this.accessToken = json.access_token;
    this.accessTokenExpiresAt = Date.now() + json.expires_in * 1000;
  }

  private async refresh(): Promise<string | null> {
    const { clientId, refreshToken } = store.get("spotify") || {};
    if (!clientId || !refreshToken) {
      return null;
    }
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
      }),
    });
    if (!response.ok) {
      // A revoked or expired refresh token means the user has to log in again
      console.error("Spotify token refresh failed:", await response.text());
      store.set("spotify", { clientId });
      return null;
    }
    const json = await response.json();
    this.setTokens(json);
    // PKCE refresh tokens rotate, so keep the newest one
    if (json.refresh_token) {
      store.set("spotify", { clientId, refreshToken: json.refresh_token });
    }
    return this.accessToken;
  }

  /**
   * Show Spotify's consent page in a window and wait for it to redirect to
   * the loopback server with an authorization code.
   */
  private authorize(
    clientId: string,
    codeChallenge: string,
    state: string
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let authWindow: BrowserWindow | undefined;

      const finish = (error: Error | null, code?: string) => {
        if (settled) return;
        settled = true;
        server.close();
        if (authWindow && !authWindow.isDestroyed()) {
          authWindow.close();
        }
        error ? reject(error) : resolve(code);
      };

      const server = http.createServer((req, res) => {
        const url = new URL(req.url ?? "/", SPOTIFY_REDIRECT_URI);
        if (url.pathname !== "/callback") {
          res.writeHead(404).end();
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<p>Logged in to Spotify. You can close this window.</p>");

        const error = url.searchParams.get("error");
        const code = url.searchParams.get("code");
        if (error) {
          finish(new Error(`Spotify login failed: ${error}`));
        } else if (url.searchParams.get("state") !== state || !code) {
          finish(new Error("Spotify login failed: invalid response"));
        } else {
          finish(null, code);
        }
      });

      server.on("error", (err) => finish(err));
      server.listen(REDIRECT_PORT, "127.0.0.1", () => {
        const authorizeUrl = new URL("https://accounts.spotify.com/authorize");
        authorizeUrl.search = new URLSearchParams({
          client_id: clientId,
          response_type: "code",
          redirect_uri: SPOTIFY_REDIRECT_URI,
          code_challenge_method: "S256",
          code_challenge: codeChallenge,
          scope: SCOPES.join(" "),
          state,
        }).toString();

        authWindow = new BrowserWindow({
          width: 500,
          height: 750,
          title: "Log in to Spotify",
          autoHideMenuBar: true,
        });
        authWindow.on("closed", () =>
          finish(new Error("Spotify login was cancelled"))
        );
        authWindow.loadURL(authorizeUrl.toString());
      });
    });
  }
}
