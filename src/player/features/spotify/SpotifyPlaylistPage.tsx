import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import Clear from "@mui/icons-material/CloseRounded";
import Pause from "@mui/icons-material/PauseRounded";
import PlayArrow from "@mui/icons-material/PlayArrowRounded";
import Schedule from "@mui/icons-material/ScheduleRounded";
import Search from "@mui/icons-material/SearchRounded";
import ShuffleIcon from "@mui/icons-material/ShuffleRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import ListItemButton from "@mui/material/ListItemButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { incomingRingSx } from "../player/incoming";
import { Cover, NowPlayingBars, SpotifyPage } from "./SpotifyCommon";
import {
  descriptionText,
  fetchPlaylistTracks,
  formatDuration,
  formatLongDuration,
  playlistImage,
  playlistTrackCount,
  SpotifyApiError,
  spotifyFetch,
  SpotifyPlaylist,
  SpotifyPlaylistTrack,
  trackImage,
} from "./spotifyApi";
import { useSpotifyLibrary } from "./SpotifyLibraryProvider";
import { useSpotify } from "./SpotifyProvider";
import { useSpotifyPlaylist } from "./useSpotifyPlaylist";

// Songs of playlists opened this session, so going back to one is instant
const trackCache = new Map<string, SpotifyPlaylistTrack[]>();

type TracksState =
  | { status: "loading"; tracks: SpotifyPlaylistTrack[]; total?: number }
  | { status: "ready"; tracks: SpotifyPlaylistTrack[] }
  /** Spotify only lists the songs of playlists the user owns or collaborates on */
  | { status: "restricted" }
  | { status: "error"; message: string };

function usePlaylistTracks(playlistId: string, reloadKey: number) {
  const [state, setState] = useState<TracksState>(() => {
    const cached = trackCache.get(playlistId);
    return cached
      ? { status: "ready", tracks: cached }
      : { status: "loading", tracks: [] };
  });

  useEffect(() => {
    const cached = trackCache.get(playlistId);
    if (cached && reloadKey === 0) {
      setState({ status: "ready", tracks: cached });
      return;
    }
    let cancelled = false;
    setState({ status: "loading", tracks: [] });
    fetchPlaylistTracks(playlistId, (tracks, total) => {
      if (!cancelled) setState({ status: "loading", tracks, total });
    }).then(
      (tracks) => {
        if (cancelled) return;
        trackCache.set(playlistId, tracks);
        setState({ status: "ready", tracks });
      },
      (e: Error) => {
        if (cancelled) return;
        if (e instanceof SpotifyApiError && e.status === 403) {
          setState({ status: "restricted" });
        } else {
          setState({ status: "error", message: e.message });
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [playlistId, reloadKey]);

  return state;
}

/** The playlist from the library, or loaded on its own if it isn't there */
function usePlaylist(playlistId: string) {
  const library = useSpotifyLibrary();
  const fromLibrary = library.playlistsById[playlistId];
  const [loaded, setLoaded] = useState<SpotifyPlaylist>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (fromLibrary || library.status !== "ready") return;
    let cancelled = false;
    spotifyFetch<SpotifyPlaylist>(`/playlists/${playlistId}`).then(
      (playlist) => !cancelled && setLoaded(playlist ?? undefined),
      (e: Error) => !cancelled && setError(e.message)
    );
    return () => {
      cancelled = true;
    };
  }, [playlistId, fromLibrary, library.status]);

  return { playlist: fromLibrary ?? loaded, error };
}

export function SpotifyPlaylistPage() {
  const { playlistId } = useParams();
  const { playlist, error } = usePlaylist(playlistId);
  const [reloadKey, setReloadKey] = useState(0);
  const tracksState = usePlaylistTracks(playlistId, reloadKey);
  const controls = useSpotifyPlaylist(playlist);
  const { playback, playing: spotifyPlaying } = useSpotify();
  const [filter, setFilter] = useState("");
  // Which button started the switch, to show its progress on it
  const [startedWith, setStartedWith] = useState<"play" | "shuffle" | "song">();
  const startingWith = controls.incoming ? startedWith : undefined;
  useEffect(() => {
    if (!controls.incoming) setStartedWith(undefined);
  }, [controls.incoming]);
  const incomingUri = controls.incoming?.trackUri;
  const { play } = controls;
  const playSong = useCallback(
    (track: SpotifyPlaylistTrack) => {
      setStartedWith("song");
      play({ track });
    },
    [play]
  );

  const currentUri = controls.isCurrent
    ? playback?.track_window.current_track?.uri
    : undefined;

  const tracks = "tracks" in tracksState ? tracksState.tracks : [];
  const search = filter.trim().toLowerCase();
  const visible = useMemo(
    () =>
      tracks
        .map((track, index) => ({ track, index }))
        .filter(
          ({ track }) =>
            !search ||
            track.name.toLowerCase().includes(search) ||
            track.album?.name?.toLowerCase().includes(search) ||
            track.artists.some((artist) =>
              artist.name.toLowerCase().includes(search)
            )
        ),
    [tracks, search]
  );

  const playable = tracks.filter(
    (track) => !track.is_local && track.is_playable !== false
  );
  // Start on a real song when the list is loaded, so the player can show
  // which one is coming
  function handlePlay() {
    setStartedWith("play");
    controls.play({ shuffle: false, track: playable[0] });
  }
  function handleShuffle() {
    setStartedWith("shuffle");
    controls.play({
      shuffle: true,
      track: playable[Math.floor(Math.random() * playable.length)],
    });
  }

  if (!playlist) {
    return (
      <SpotifyPage title={error ? "Playlist not found" : ""}>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <HeroSkeleton />
        )}
      </SpotifyPage>
    );
  }

  const count = playlistTrackCount(playlist);
  const description = descriptionText(playlist.description);
  const totalMs =
    tracksState.status === "ready"
      ? tracks.reduce((sum, track) => sum + (track.duration_ms ?? 0), 0)
      : 0;
  const meta = [
    playlist.owner.display_name,
    count !== undefined && `${count} ${count === 1 ? "song" : "songs"}`,
    totalMs > 0 && formatLongDuration(totalMs),
  ].filter(Boolean);
  const hasSongs = count === undefined || count > 0;

  return (
    <SpotifyPage title={playlist.name}>
      <Stack direction="row" gap={3} alignItems="flex-end" sx={{ mb: 4 }}>
        <Cover
          src={playlistImage(playlist)}
          alt=""
          size={168}
          radius={2}
          sx={{ boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)" }}
        />
        <Stack gap={1.5} sx={{ minWidth: 0, flexGrow: 1 }}>
          {description && (
            <Typography
              color="text.secondary"
              sx={{
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                maxWidth: "70ch",
              }}
            >
              {description}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary">
            {meta.join(" · ")}
          </Typography>
          <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap">
            <Button
              variant="contained"
              size="large"
              disabled={!controls.ready || !hasSongs}
              startIcon={
                startingWith === "play" ? (
                  <CircularProgress size={18} thickness={5} color="inherit" />
                ) : controls.playing ? (
                  <Pause />
                ) : (
                  <PlayArrow />
                )
              }
              aria-busy={startingWith === "play"}
              onClick={() =>
                startingWith
                  ? undefined
                  : controls.isCurrent
                    ? controls.playPause()
                    : handlePlay()
              }
              sx={{ borderRadius: 6, px: 3, color: "#1e2231" }}
            >
              {startingWith === "play"
                ? "Starting…"
                : controls.playing
                  ? "Pause"
                  : controls.isCurrent
                    ? "Resume"
                    : "Play"}
            </Button>
            <Tooltip title="Start at a random song and keep shuffling">
              <span>
                <Button
                  variant="outlined"
                  size="large"
                  disabled={!controls.ready || !hasSongs}
                  startIcon={
                    startingWith === "shuffle" ? (
                      <CircularProgress size={18} thickness={5} color="inherit" />
                    ) : (
                      <ShuffleIcon />
                    )
                  }
                  aria-busy={startingWith === "shuffle"}
                  onClick={handleShuffle}
                  sx={{
                    borderRadius: 6,
                    px: 3,
                    ...(startingWith === "shuffle" && {
                      bgcolor: "rgba(187, 153, 255, 0.12)",
                    }),
                  }}
                >
                  {startingWith === "shuffle" ? "Shuffling…" : "Shuffle"}
                </Button>
              </span>
            </Tooltip>
            <Box sx={{ flexGrow: 1 }} />
            {tracks.length > 0 && (
              <TextField
                size="small"
                placeholder="Filter songs"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setFilter("");
                }}
                sx={{ width: 220 }}
                slotProps={{
                  htmlInput: { "aria-label": "Filter songs" },
                  input: {
                    sx: { borderRadius: 5 },
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    ),
                    endAdornment: filter ? (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          edge="end"
                          aria-label="Clear filter"
                          onClick={() => setFilter("")}
                        >
                          <Clear fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ) : undefined,
                  },
                }}
              />
            )}
          </Stack>
        </Stack>
      </Stack>

      {tracksState.status === "restricted" ? (
        <Alert severity="info">
          Spotify only lets apps list the songs in playlists you own or
          collaborate on. You can still play or shuffle this playlist.
        </Alert>
      ) : tracksState.status === "error" ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        >
          Couldn't load the songs. {tracksState.message}
        </Alert>
      ) : (
        <>
          <TrackHeader />
          {visible.map(({ track, index }) => (
            <TrackRow
              key={`${track.uri}-${index}`}
              track={track}
              index={index}
              current={track.uri === currentUri}
              playing={track.uri === currentUri && spotifyPlaying}
              incoming={track.uri === incomingUri}
              disabled={!controls.ready}
              onPlay={playSong}
            />
          ))}
          {tracksState.status === "loading" && (
            <TrackSkeletons
              count={Math.min(
                12,
                (tracksState.total ?? count ?? 12) - tracks.length
              )}
            />
          )}
          {tracksState.status === "ready" && tracks.length === 0 && (
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              This playlist doesn't have any songs.
            </Typography>
          )}
          {search && visible.length === 0 && tracks.length > 0 && (
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              No songs match “{filter.trim()}”.
            </Typography>
          )}
        </>
      )}
    </SpotifyPage>
  );
}

const COLUMNS = {
  display: "grid",
  gridTemplateColumns: {
    xs: "32px minmax(0, 1fr) 56px",
    md: "32px minmax(0, 3fr) minmax(0, 2fr) 56px",
  },
  alignItems: "center",
  columnGap: 2,
} as const;

function TrackHeader() {
  return (
    <Box
      sx={{
        ...COLUMNS,
        px: 2,
        // Line up with the rows, which have the theme's list item margin
        mx: 1,
        pb: 1,
        mb: 1,
        borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
        color: "text.secondary",
        typography: "body2",
      }}
    >
      <Box sx={{ textAlign: "right" }}>#</Box>
      <Box>Title</Box>
      <Box sx={{ display: { xs: "none", md: "block" } }}>Album</Box>
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Schedule fontSize="small" aria-label="Duration" />
      </Box>
    </Box>
  );
}

const TrackRow = memo(function TrackRow({
  track,
  index,
  current,
  playing,
  incoming,
  disabled,
  onPlay,
}: {
  track: SpotifyPlaylistTrack;
  index: number;
  current: boolean;
  playing: boolean;
  /** Being switched to, until it starts */
  incoming: boolean;
  disabled: boolean;
  onPlay: (track: SpotifyPlaylistTrack) => void;
}) {
  const unavailable = track.is_local || track.is_playable === false;
  const artists = track.artists.map((artist) => artist.name).join(", ");

  const row = (
    <ListItemButton
      dense
      disabled={disabled || unavailable}
      selected={current}
      onClick={() => onPlay(track)}
      aria-label={`Play ${track.name} by ${artists}`}
      aria-busy={incoming}
      sx={{
        ...COLUMNS,
        py: 0.75,
        ...(incoming && {
          ...incomingRingSx,
          bgcolor: "rgba(187, 153, 255, 0.1)",
        }),
        // Long playlists stay fast as offscreen rows skip rendering
        contentVisibility: "auto",
        containIntrinsicSize: "auto 56px",
        "& .track-index": { display: "block" },
        "& .track-play": { display: "none" },
        "&:hover .track-index, &:focus-visible .track-index": {
          display: current ? "block" : "none",
        },
        "&:hover .track-play, &:focus-visible .track-play": {
          display: current ? "none" : "flex",
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-end",
          color: "text.secondary",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {incoming ? (
          <CircularProgress size={14} thickness={6} aria-label="Starting" />
        ) : current ? (
          <NowPlayingBars playing={playing} />
        ) : (
          <>
            <Box component="span" className="track-index">
              {index + 1}
            </Box>
            <PlayArrow className="track-play" fontSize="small" sx={{ color: "text.primary" }} />
          </>
        )}
      </Box>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ minWidth: 0 }}>
        <Cover src={trackImage(track)} size={40} radius={0.75} />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              color: current || incoming ? "primary.main" : "text.primary",
              fontWeight: current || incoming ? 600 : 400,
            }}
          >
            {track.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {artists}
          </Typography>
        </Box>
      </Stack>
      <Typography
        variant="body2"
        color="text.secondary"
        noWrap
        sx={{ display: { xs: "none", md: "block" } }}
      >
        {track.album?.name}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}
      >
        {track.duration_ms ? formatDuration(track.duration_ms) : ""}
      </Typography>
    </ListItemButton>
  );

  return unavailable ? (
    <Tooltip
      title={track.is_local ? "Local files can't be played here" : "Not available on Spotify"}
      placement="top-start"
    >
      <span>{row}</span>
    </Tooltip>
  ) : (
    row
  );
});

function TrackSkeletons({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: Math.max(0, count) }, (_, index) => (
        <Box key={index} sx={{ ...COLUMNS, px: 2, mx: 1, py: 1 }} aria-hidden>
          <Skeleton variant="text" sx={{ justifySelf: "end", width: 16 }} />
          <Stack direction="row" gap={1.5} alignItems="center">
            <Skeleton variant="rounded" width={40} height={40} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton variant="text" sx={{ width: "60%" }} />
              <Skeleton variant="text" sx={{ width: "35%" }} />
            </Box>
          </Stack>
          <Skeleton variant="text" sx={{ display: { xs: "none", md: "block" }, width: "70%" }} />
          <Skeleton variant="text" sx={{ justifySelf: "end", width: 32 }} />
        </Box>
      ))}
    </>
  );
}

function HeroSkeleton() {
  return (
    <Stack direction="row" gap={3} alignItems="flex-end" aria-hidden>
      <Skeleton variant="rounded" width={168} height={168} sx={{ borderRadius: 2 }} />
      <Stack gap={1.5} sx={{ flexGrow: 1 }}>
        <Skeleton variant="text" sx={{ width: "50%" }} />
        <Skeleton variant="text" sx={{ width: "30%" }} />
        <Skeleton variant="rounded" width={240} height={42} sx={{ borderRadius: 6 }} />
      </Stack>
    </Stack>
  );
}
