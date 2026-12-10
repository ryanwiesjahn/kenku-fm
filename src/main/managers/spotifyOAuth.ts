import { BrowserWindow } from "electron";
import Store from "electron-store";
import http from "http";
import crypto from "crypto";

export type SpotifyTokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
};

function base64Url(buffer: Buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Spotify refused the request, as opposed to it not reaching Spotify */
class SpotifyTokenError extends Error {}

async function requestToken(
  params: Record<string, string>
): Promise<SpotifyTokenResponse> {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  if (!response.ok) {
    throw new SpotifyTokenError(
      `Spotify token request failed: ${await response.text()}`
    );
  }
  return response.json();
}

/**
 * Log in with Spotify OAuth (authorization code + PKCE): show Spotify's
 * consent page in a window and wait for it to redirect to a loopback server.
 */
export async function spotifyAuthorize({
  clientId,
  redirectUri,
  scopes,
  title,
}: {
  clientId: string;
  /** Must be an http loopback IP literal URI registered for the client */
  redirectUri: string;
  scopes: string[];
  title: string;
}): Promise<SpotifyTokenResponse> {
  const codeVerifier = base64Url(crypto.randomBytes(64));
  const codeChallenge = base64Url(
    crypto.createHash("sha256").update(codeVerifier).digest()
  );
  const state = base64Url(crypto.randomBytes(16));
  const redirect = new URL(redirectUri);

  const code = await new Promise<string>((resolve, reject) => {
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
      const url = new URL(req.url ?? "/", redirectUri);
      if (url.pathname !== redirect.pathname) {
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
    server.listen(Number(redirect.port), redirect.hostname, () => {
      const authorizeUrl = new URL("https://accounts.spotify.com/authorize");
      authorizeUrl.search = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: redirectUri,
        code_challenge_method: "S256",
        code_challenge: codeChallenge,
        scope: scopes.join(" "),
        state,
      }).toString();

      authWindow = new BrowserWindow({
        width: 500,
        height: 750,
        title,
        autoHideMenuBar: true,
      });
      authWindow.on("closed", () =>
        finish(new Error("Spotify login was cancelled"))
      );
      authWindow.loadURL(authorizeUrl.toString());
    });
  });

  return requestToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: codeVerifier,
  });
}

type StoredLogin = {
  clientId?: string;
  refreshToken?: string;
};

const store = new Store<Record<string, StoredLogin>>();

/**
 * Keeps one Spotify login: the refresh token is persisted with electron-store
 * and access tokens are refreshed on demand.
 */
export class SpotifyTokens {
  private accessToken?: string;
  private accessTokenExpiresAt = 0;
  private refreshing?: Promise<string | null>;

  constructor(private storeKey: string) {}

  get stored(): StoredLogin {
    return store.get(this.storeKey) ?? {};
  }

  private set stored(value: StoredLogin) {
    store.set(this.storeKey, value);
  }

  /** Save a new login, keeping the client id when logging out */
  save(clientId: string, tokens: SpotifyTokenResponse) {
    this.setAccessToken(tokens);
    this.stored = { clientId, refreshToken: tokens.refresh_token };
  }

  clear() {
    this.stored = { clientId: this.stored.clientId };
    this.accessToken = undefined;
    this.accessTokenExpiresAt = 0;
  }

  /** Resolves to null when not logged in */
  getAccessToken = async (): Promise<string | null> => {
    // Refresh a minute early so a token is never used right as it expires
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

  private setAccessToken(tokens: SpotifyTokenResponse) {
    this.accessToken = tokens.access_token;
    this.accessTokenExpiresAt = Date.now() + tokens.expires_in * 1000;
  }

  private async refresh(): Promise<string | null> {
    const { clientId, refreshToken } = this.stored;
    if (!clientId || !refreshToken) {
      return null;
    }
    let tokens: SpotifyTokenResponse;
    try {
      tokens = await requestToken({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
      });
    } catch (e) {
      if (!(e instanceof SpotifyTokenError)) {
        throw e;
      }
      // A revoked or expired refresh token means logging in again
      console.error(e.message);
      this.clear();
      return null;
    }
    this.setAccessToken(tokens);
    // PKCE refresh tokens rotate, so keep the newest one
    if (tokens.refresh_token) {
      this.stored = { clientId, refreshToken: tokens.refresh_token };
    }
    return this.accessToken;
  }
}
