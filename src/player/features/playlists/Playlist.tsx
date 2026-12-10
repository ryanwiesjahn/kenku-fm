import React, { useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import Add from "@mui/icons-material/AddRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Pause from "@mui/icons-material/PauseRounded";
import PlayArrow from "@mui/icons-material/PlayArrowRounded";
import Shuffle from "@mui/icons-material/ShuffleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";

import { destructiveMenuItem, easeOut, ink } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { Directories } from "../../common/audioFiles";
import {
  DropOverlay,
  EmptyState,
  HeaderActions,
  idleHover,
  overlayFocus,
  Page,
  PageHeader,
  plural,
  revealSx,
  statusSx,
} from "../../common/page";
import { SortableEntry, SortableList } from "../../common/Sortable";
import { useDropTargets } from "../../common/useDropTargets";
import { useMenu } from "../../common/useMenu";
import { Lamp, STATE_COLOR, STATE_LABEL, STATE_WASH, STATE_WASH_HIGH } from "../library/Lamp";
import { PlayState, usePlay, usePlayStateOf } from "../library/PlayProvider";
import { sourceKey } from "../library/source";
import {
  addTracksToQueueIfNeeded,
  moveQueueIfNeeded,
  playPause,
  removeTrackFromQueue,
  shuffle,
  startQueue,
  stopTrack,
} from "./playlistPlaybackSlice";
import { PlaylistMenu, usePlaylistActions } from "./PlaylistActions";
import { addTracks, moveTrack, removeTrack, restoreTrack, Track } from "./playlistsSlice";
import { TrackAdd } from "./TrackAdd";
import { TrackSettings } from "./TrackSettings";

const ACTIONS_WIDTH = 40;

type PlaylistProps = {
  onPlay: (track: Track) => void;
};

/** One local playlist's tracks, in the order they play when not shuffled */
export function Playlist({ onPlay }: PlaylistProps) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const store = useStore<RootState>();
  const { playlistId } = useParams();
  const playlists = useSelector((state: RootState) => state.playlists);
  const playlist = playlists.playlists.byId[playlistId ?? ""];
  const stateOf = usePlayStateOf();
  const { play, togglePlaying } = usePlay();
  const actions = usePlaylistActions({
    afterDelete: () => navigate("/playlists", { replace: true }),
  });
  const menu = useMenu();
  const [adding, setAdding] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [removed, setRemoved] = useState<{ track: Track; index: number } | null>(null);

  const { over, handlers } = useDropTargets((directories: Directories) => {
    if (!playlist) return;
    const tracks = Object.values(directories).flatMap((directory) => directory.audioFiles);
    if (tracks.length === 0) return;
    dispatch(addTracks({ tracks, playlistId: playlist.id }));
    dispatch(
      addTracksToQueueIfNeeded({
        playlistId: playlist.id,
        trackIds: tracks.map((track) => track.id),
      }),
    );
  });

  if (!playlist) {
    return (
      <Page>
        <PageHeader title="Playlist" onBack={() => navigate("/playlists")} backLabel="Local playlists" />
        <EmptyState
          title="This playlist is gone"
          actions={
            <Button variant="outlined" onClick={() => navigate("/playlists")}>
              Back to local playlists
            </Button>
          }
        >
          It may have been deleted. Your other playlists are still there.
        </EmptyState>
      </Page>
    );
  }

  const tracks = playlist.tracks.map((id) => playlists.tracks[id]).filter(Boolean);
  const state = stateOf(sourceKey({ type: "playlist", playlistId: playlist.id }));

  /** Play always shuffles here: start anywhere, then keep shuffling */
  function handlePlay() {
    if (state === "incoming") return;
    if (state === "live" || state === "paused") {
      togglePlaying();
      return;
    }
    dispatch(shuffle(true));
    play({ type: "playlist", playlistId: playlist.id });
  }

  function playTrack(track: Track) {
    dispatch(startQueue({ tracks: [...playlist.tracks], trackId: track.id, playlistId: playlist.id }));
    onPlay(track);
  }

  function toggleTrack(track: Track) {
    const playback = store.getState().playlistPlayback;
    if (playback.incoming?.trackId === track.id) return;
    if (playback.track?.id === track.id) dispatch(playPause(!playback.playing));
    else playTrack(track);
  }

  function removeWithUndo(track: Track) {
    const playback = store.getState().playlistPlayback;
    if (playback.track?.id === track.id) {
      dispatch(playPause(false));
      dispatch(stopTrack());
    }
    const index = playlist.tracks.indexOf(track.id);
    dispatch(removeTrack({ trackId: track.id, playlistId: playlist.id }));
    dispatch(removeTrackFromQueue({ trackId: track.id, playlistId: playlist.id }));
    setRemoved({ track, index });
  }

  function undoRemove() {
    if (!removed) return;
    dispatch(restoreTrack({ ...removed, playlistId: playlist.id }));
    dispatch(
      addTracksToQueueIfNeeded({ playlistId: playlist.id, trackIds: [removed.track.id] }),
    );
    setRemoved(null);
  }

  const PlayIcon = state === "live" ? Pause : state === "paused" ? PlayArrow : Shuffle;
  const rowProps = {
    onToggle: toggleTrack,
    onEdit: setEditingTrack,
    onRemove: removeWithUndo,
  };

  return (
    <Page {...handlers}>
      <PageHeader
        title={playlist.title}
        detail={plural(tracks.length, "track")}
        onBack={() => navigate("/playlists")}
        backLabel="Local playlists"
        hideTitleBelow={560}
      >
        <HeaderActions>
          <Button
            variant="contained"
            startIcon={<PlayIcon />}
            onClick={handlePlay}
            disabled={tracks.length === 0 || state === "incoming"}
            title={state === "idle" || state === "previous" ? "Plays in shuffled order" : undefined}
          >
            {state === "incoming"
              ? "Starting…"
              : state === "live"
                ? "Pause"
                : state === "paused"
                  ? "Resume"
                  : "Play"}
          </Button>
          <Button variant="outlined" startIcon={<Add />} onClick={() => setAdding(true)}>
            Add tracks
          </Button>
          <IconButton
            aria-label={`More for ${playlist.title}`}
            aria-haspopup="menu"
            onClick={(event) => menu.openFrom(event.currentTarget)}
          >
            <MoreHoriz />
          </IconButton>
          <PlaylistMenu
            playlist={playlist}
            state={state}
            menu={menu}
            onPlay={handlePlay}
            actions={actions}
          />
        </HeaderActions>
      </PageHeader>

      {tracks.length === 0 ? (
        <EmptyState
          title="No tracks yet"
          actions={
            <Button variant="contained" startIcon={<Add />} onClick={() => setAdding(true)}>
              Add tracks
            </Button>
          }
        >
          Add audio files from your computer or a URL, or drop files and
          folders anywhere on this page.
        </EmptyState>
      ) : (
        <Box role="list" aria-label={`Tracks in ${playlist.title}`} sx={{ pt: 1 }}>
          <SortableList
            ids={playlist.tracks}
            layout="list"
            onMove={(active, overId) => {
              dispatch(moveTrack({ playlistId: playlist.id, active, over: overId }));
              dispatch(moveQueueIfNeeded({ playlistId: playlist.id, active, over: overId }));
            }}
            renderOverlay={(id) =>
              playlists.tracks[id] ? (
                <TrackRow track={playlists.tracks[id]} number={playlist.tracks.indexOf(id) + 1} {...rowProps} />
              ) : null
            }
          >
            {tracks.map((track, index) => (
              <SortableEntry key={track.id} id={track.id}>
                <TrackRow track={track} number={index + 1} {...rowProps} />
              </SortableEntry>
            ))}
          </SortableList>
        </Box>
      )}

      <DropOverlay
        open={over !== undefined}
        label={`Drop to add to “${playlist.title}”`}
        detail="Audio files in folders are added too."
      />
      <TrackAdd playlistId={playlist.id} open={adding} onClose={() => setAdding(false)} />
      <TrackSettings track={editingTrack} onClose={() => setEditingTrack(null)} />
      {actions.dialogs}
      <Snackbar
        open={Boolean(removed)}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setRemoved(null);
        }}
        message={removed ? `Removed “${removed.track.title}”` : ""}
        // The player bar has the bottom of the window
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        action={
          <Button color="inherit" size="small" onClick={undoRemove}>
            Undo
          </Button>
        }
      />
    </Page>
  );
}

function useTrackState(trackId: string): PlayState {
  return useSelector((state: RootState) => {
    const playback = state.playlistPlayback;
    if (playback.incoming?.trackId === trackId) return "incoming";
    if (playback.track?.id !== trackId) return "idle";
    return playback.playing ? "live" : "paused";
  });
}

function TrackRow({
  track,
  number,
  onToggle,
  onEdit,
  onRemove,
}: {
  track: Track;
  number: number;
  onToggle: (track: Track) => void;
  onEdit: (track: Track) => void;
  onRemove: (track: Track) => void;
}) {
  const state = useTrackState(track.id);
  const menu = useMenu();
  const act = (action: () => void) => () => {
    menu.close();
    action();
  };
  return (
    <Box
      role="listitem"
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          position: "relative",
          display: "grid",
          gridTemplateColumns: `28px minmax(0, 1fr) auto ${ACTIONS_WIDTH}px`,
          alignItems: "center",
          columnGap: 1.25,
          minHeight: 40,
          pl: 1,
          pr: 0.5,
          borderRadius: 1,
          bgcolor: STATE_WASH[state] ?? "transparent",
          transition: `background-color 150ms ${easeOut}`,
          "&:hover": { bgcolor: STATE_WASH_HIGH[state] ?? idleHover },
        },
        revealSx,
      ]}
    >
      <ButtonBase
        onClick={() => onToggle(track)}
        aria-label={`${state === "live" ? "Pause" : state === "paused" ? "Resume" : "Play"} ${track.title}`}
        aria-busy={state === "incoming"}
        sx={{ position: "absolute", inset: 0, right: ACTIONS_WIDTH, borderRadius: 1, ...overlayFocus }}
      />
      <Box sx={{ display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        {state === "idle" ? (
          <Typography
            variant="body2"
            sx={{ color: ink.textMuted, fontVariantNumeric: "tabular-nums" }}
          >
            {number}
          </Typography>
        ) : (
          <Lamp state={state} />
        )}
      </Box>
      <Typography
        noWrap
        title={track.title}
        sx={{
          fontSize: "0.9375rem",
          fontWeight: state === "idle" ? 400 : 600,
          color: state === "idle" ? ink.text : STATE_COLOR[state],
          pointerEvents: "none",
        }}
      >
        {track.title}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", pointerEvents: "none" }}>
        {state !== "idle" && (
          <Box component="span" sx={{ ...statusSx, color: STATE_COLOR[state] }}>
            {STATE_LABEL[state]}
          </Box>
        )}
      </Box>
      <Box className={menu.open ? "row-reveal is-open" : "row-reveal"}>
        <IconButton
          size="small"
          aria-label={`More for ${track.title}`}
          aria-haspopup="menu"
          onClick={(event) => menu.openFrom(event.currentTarget)}
        >
          <MoreHoriz fontSize="small" />
        </IconButton>
      </Box>
      <Menu {...menu.menuProps} onPointerDown={(event) => event.stopPropagation()}>
        <MenuItem onClick={act(() => onToggle(track))} disabled={state === "incoming"}>
          {state === "incoming"
            ? "Starting…"
            : state === "live"
              ? "Pause"
              : state === "paused"
                ? "Resume"
                : "Play from here"}
        </MenuItem>
        <MenuItem onClick={act(() => onEdit(track))}>Edit…</MenuItem>
        <MenuItem onClick={act(() => navigator.clipboard.writeText(track.id))}>
          Copy ID
        </MenuItem>
        <Divider />
        <MenuItem onClick={act(() => onRemove(track))} sx={destructiveMenuItem}>
          Remove from playlist
        </MenuItem>
      </Menu>
    </Box>
  );
}
