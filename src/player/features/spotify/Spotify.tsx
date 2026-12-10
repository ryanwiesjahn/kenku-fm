import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Back from "@mui/icons-material/ChevronLeftRounded";
import PlayArrow from "@mui/icons-material/PlayArrowRounded";
import Pause from "@mui/icons-material/PauseRounded";
import Next from "@mui/icons-material/SkipNextRounded";
import Previous from "@mui/icons-material/SkipPreviousRounded";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { useSpotify } from "./SpotifyProvider";
import { parseSpotifyUri, spotifyFetch } from "./spotifyApi";

type SpotifyPlaylist = {
  id: string;
  uri: string;
  name: string;
  images: { url: string }[] | null;
  owner: { display_name: string };
};

type SpotifyUser = {
  display_name: string;
  product?: string;
};

export function Spotify({ onError }: { onError: (message: string) => void }) {
  const navigate = useNavigate();
  const { loggedIn } = useSpotify();

  return (
    <Container
      sx={{ display: "flex", flexDirection: "column", gap: 2, mb: "248px" }}
    >
      <Stack p={4} pb={0} direction="row" alignItems="center">
        <IconButton onClick={() => navigate(-1)} sx={{ mr: 2 }}>
          <Back />
        </IconButton>
        <Typography variant="h3" noWrap>
          Spotify
        </Typography>
      </Stack>
      {loggedIn === undefined ? (
        <CircularProgress sx={{ alignSelf: "center" }} />
      ) : loggedIn ? (
        <SpotifyLoggedIn onError={onError} />
      ) : (
        <SpotifyLogin onError={onError} />
      )}
    </Container>
  );
}

function SpotifyLogin({ onError }: { onError: (message: string) => void }) {
  const { login } = useSpotify();
  const [clientId, setClientId] = useState(() =>
    window.player.spotifyGetClientId()
  );
  const [loading, setLoading] = useState(false);
  const redirectUri = window.player.spotifyGetRedirectUri();

  async function handleLogin() {
    setLoading(true);
    try {
      await login(clientId.trim());
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent>
        <Stack gap={2}>
          <Typography>
            Create an app on the Spotify Developer Dashboard, add{" "}
            <code>{redirectUri}</code> as a redirect URI, and enable the Web
            API and Web Playback SDK. Then paste its Client ID here. Playback
            requires Spotify Premium.
          </Typography>
          <TextField
            label="Client ID"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            fullWidth
          />
          <Button
            variant="contained"
            disabled={!clientId.trim() || loading}
            onClick={handleLogin}
          >
            {loading ? "Waiting for Spotify…" : "Log in to Spotify"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function SpotifyLoggedIn({ onError }: { onError: (message: string) => void }) {
  const { deviceId, play, logout } = useSpotify();
  const [user, setUser] = useState<SpotifyUser>();
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>();
  const [playlistsError, setPlaylistsError] = useState<string>();
  const [link, setLink] = useState("");

  useEffect(() => {
    spotifyFetch<SpotifyUser>("/me").then(setUser, (e) => onError(e.message));
    spotifyFetch<{ items: SpotifyPlaylist[] }>("/me/playlists?limit=50").then(
      (page) => setPlaylists(page?.items.filter(Boolean) ?? []),
      (e) => {
        setPlaylistsError(e.message);
        onError(e.message);
      }
    );
  }, []);

  function handlePlay(uri: string) {
    play(uri).catch((e) => onError(e.message));
  }

  const linkUri = parseSpotifyUri(link);

  return (
    <>
      <Card>
        <CardContent>
          <Stack direction="row" alignItems="center" gap={2}>
            <Typography sx={{ flexGrow: 1 }}>
              Logged in{user ? ` as ${user.display_name}` : ""}
            </Typography>
            <Button onClick={() => logout()}>Log out</Button>
          </Stack>
          {/* Spotify dropped `product` from /me for dev mode apps in Feb 2026 */}
          {user?.product && user.product !== "premium" && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Spotify only allows playback in other apps for Premium accounts.
            </Alert>
          )}
          {!deviceId && (
            <Stack direction="row" alignItems="center" gap={1} sx={{ mt: 2 }}>
              <CircularProgress size={16} />
              <Typography variant="body2">Connecting player…</Typography>
            </Stack>
          )}
        </CardContent>
      </Card>
      <SpotifyNowPlaying onError={onError} />
      <Card>
        <CardContent>
          <Stack
            component="form"
            direction="row"
            gap={1}
            onSubmit={(e) => {
              e.preventDefault();
              if (linkUri) handlePlay(linkUri);
            }}
          >
            <TextField
              label="Song, album or playlist link"
              placeholder="https://open.spotify.com/track/…"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              size="small"
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              disabled={!linkUri || !deviceId}
            >
              Play
            </Button>
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h5">Your Playlists</Typography>
          {playlistsError ? (
            <Alert severity="error" sx={{ mt: 2 }}>
              {playlistsError}
            </Alert>
          ) : !playlists ? (
            <CircularProgress sx={{ mt: 2 }} />
          ) : (
            <List>
              {playlists.map((playlist) => (
                <ListItemButton
                  key={playlist.id}
                  disabled={!deviceId}
                  onClick={() => handlePlay(playlist.uri)}
                >
                  <ListItemAvatar>
                    <Avatar variant="rounded" src={playlist.images?.[0]?.url} />
                  </ListItemAvatar>
                  <ListItemText
                    primary={playlist.name}
                    secondary={playlist.owner.display_name}
                  />
                </ListItemButton>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function SpotifyNowPlaying({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const { playback, player, next, previous } = useSpotify();
  const track = playback?.track_window.current_track;
  if (!track) {
    return null;
  }

  return (
    <Card>
      <CardContent>
        <Stack direction="row" alignItems="center" gap={2}>
          <Avatar
            variant="rounded"
            src={track.album.images[0]?.url}
            sx={{ width: 64, height: 64 }}
          />
          <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography noWrap>{track.name}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {track.artists.map((artist) => artist.name).join(", ")}
            </Typography>
          </Stack>
          <IconButton
            onClick={() => previous().catch((e) => onError(e.message))}
          >
            <Previous />
          </IconButton>
          <IconButton onClick={() => player?.togglePlay()}>
            {playback.paused ? <PlayArrow /> : <Pause />}
          </IconButton>
          <IconButton onClick={() => next().catch((e) => onError(e.message))}>
            <Next />
          </IconButton>
        </Stack>
      </CardContent>
    </Card>
  );
}
