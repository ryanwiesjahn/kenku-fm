import React, { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { v4 as uuid } from "uuid";

import Add from "@mui/icons-material/AddRounded";
import ArrowOutward from "@mui/icons-material/ArrowOutwardRounded";
import FolderOpen from "@mui/icons-material/FolderOpenRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { easeOut, ink } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { getRandomBackground } from "../../backgrounds";
import {
  AudioFile,
  Directories,
  getAudioFilesFromFileList,
} from "../../common/audioFiles";
import { NameDialog } from "../../common/NameDialog";
import {
  DropOverlay,
  EmptyState,
  HeaderActions,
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
import {
  Lamp,
  STATE_COLOR,
  STATE_LABEL,
  STATE_WASH,
  STATE_WASH_HIGH,
} from "../library/Lamp";
import { PlayState, usePlay, usePlayStateOf } from "../library/PlayProvider";
import { sourceKey } from "../library/source";
import { addTracksToQueueIfNeeded } from "./playlistPlaybackSlice";
import { PlaylistMenu, usePlaylistActions } from "./PlaylistActions";
import { addPlaylist, addTracks, movePlaylist, Playlist } from "./playlistsSlice";

// webkitdirectory isn't in React's input typings
const folderInputProps = { webkitdirectory: "", directory: "" } as Record<
  string,
  string
>;

const ACTIONS_WIDTH = 76;
const COLUMNS = `14px minmax(0, 1fr) auto 84px ${ACTIONS_WIDTH}px`;

/** Files picked from a folder, grouped by the folder each one sits in */
function groupByFolder(fileList: FileList) {
  const groups = new Map<string, File[]>();
  for (const file of Array.from(fileList)) {
    const parts = file.webkitRelativePath.split("/");
    const folder = parts[parts.length - 2] || "Imported";
    groups.set(folder, [...(groups.get(folder) ?? []), file]);
  }
  return Array.from(groups, ([folder, files]) => ({
    folder,
    tracks: getAudioFilesFromFileList(files),
  }));
}

/**
 * Kenku's own playlists, built from audio files. They also sit at the foot
 * of the Library; this is where they're made, ordered and filled.
 */
export function Playlists() {
  const dispatch = useDispatch();
  const playlists = useSelector((state: RootState) => state.playlists.playlists);
  const items = playlists.allIds.map((id) => playlists.byId[id]).filter(Boolean);
  const stateOf = usePlayStateOf();
  const { play, togglePlaying } = usePlay();
  const actions = usePlaylistActions();
  const [creating, setCreating] = useState(false);
  const folderInput = useRef<HTMLInputElement>(null);

  function create(title: string, tracks: AudioFile[] = []) {
    const id = uuid();
    dispatch(addPlaylist({ id, title, background: getRandomBackground(), tracks: [] }));
    if (tracks.length > 0) dispatch(addTracks({ tracks, playlistId: id }));
    return id;
  }

  const { over, handlers } = useDropTargets(
    (directories: Directories, target: string | null) => {
      const all = Object.values(directories);
      if (target) {
        const tracks = all.flatMap((directory) => directory.audioFiles);
        if (tracks.length === 0) return;
        dispatch(addTracks({ tracks, playlistId: target }));
        dispatch(
          addTracksToQueueIfNeeded({
            playlistId: target,
            trackIds: tracks.map((track) => track.id),
          }),
        );
        return;
      }
      for (const directory of all) {
        if (directory.audioFiles.length === 0) continue;
        create(
          directory.path === "/" ? "New playlist" : directory.name,
          directory.audioFiles,
        );
      }
    },
  );

  function handleFolderPick(event: React.ChangeEvent<HTMLInputElement>) {
    const list = event.target.files;
    if (list && list.length > 0) {
      for (const { folder, tracks } of groupByFolder(list)) {
        if (tracks.length > 0) create(folder, tracks);
      }
    }
    event.target.value = "";
  }

  function onPlay(playlist: Playlist) {
    const state = stateOf(sourceKey({ type: "playlist", playlistId: playlist.id }));
    if (state === "incoming") return;
    if (state === "live" || state === "paused") togglePlaying();
    else play({ type: "playlist", playlistId: playlist.id });
  }

  return (
    <Page {...handlers}>
      <PageHeader title="Local playlists" hideTitleBelow={560}>
        <HeaderActions>
          <Tooltip title="Each folder inside becomes a playlist">
            <Button
              variant="outlined"
              startIcon={<FolderOpen />}
              onClick={() => folderInput.current?.click()}
            >
              Import folder
            </Button>
          </Tooltip>
          <input
            ref={folderInput}
            type="file"
            multiple
            hidden
            onChange={handleFolderPick}
            {...folderInputProps}
          />
          <Button variant="outlined" startIcon={<Add />} onClick={() => setCreating(true)}>
            New playlist
          </Button>
        </HeaderActions>
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState
          title="No local playlists yet"
          actions={
            <>
              <Button
                variant="contained"
                startIcon={<FolderOpen />}
                onClick={() => folderInput.current?.click()}
              >
                Import folder
              </Button>
              <Button variant="outlined" startIcon={<Add />} onClick={() => setCreating(true)}>
                New playlist
              </Button>
            </>
          }
        >
          Local playlists play audio files from your computer or from URLs,
          with crossfades between tracks. Import a folder of music (each folder
          inside becomes a playlist) or drop folders on this page.
        </EmptyState>
      ) : (
        <Box role="list" aria-label="Local playlists" sx={{ pt: 1 }}>
          <SortableList
            ids={items.map((playlist) => playlist.id)}
            layout="list"
            onMove={(active, overId) => dispatch(movePlaylist({ active, over: overId }))}
            renderOverlay={(id) =>
              playlists.byId[id] ? (
                <PlaylistRow
                  playlist={playlists.byId[id]}
                  state={stateOf(sourceKey({ type: "playlist", playlistId: id }))}
                  dropping={false}
                  onPlay={onPlay}
                  actions={actions}
                />
              ) : null
            }
          >
            {items.map((playlist) => (
              <SortableEntry key={playlist.id} id={playlist.id}>
                <PlaylistRow
                  playlist={playlist}
                  state={stateOf(sourceKey({ type: "playlist", playlistId: playlist.id }))}
                  dropping={over === playlist.id}
                  onPlay={onPlay}
                  actions={actions}
                />
              </SortableEntry>
            ))}
          </SortableList>
          <Typography variant="body2" sx={{ color: ink.textMuted, pt: 2, pl: 1 }}>
            Drag to reorder. Drop audio files on a playlist to add them to it.
          </Typography>
        </Box>
      )}

      <DropOverlay
        open={over === null}
        label="Drop to make playlists"
        detail="Each folder becomes a playlist. To add tracks to a playlist you already have, drop them on it."
      />
      <NameDialog
        open={creating}
        title="New playlist"
        label="Name"
        submit="Create"
        onSubmit={(title) => create(title)}
        onClose={() => setCreating(false)}
      />
      {actions.dialogs}
    </Page>
  );
}

function PlaylistRow({
  playlist,
  state,
  dropping,
  onPlay,
  actions,
}: {
  playlist: Playlist;
  state: PlayState;
  dropping: boolean;
  onPlay: (playlist: Playlist) => void;
  actions: ReturnType<typeof usePlaylistActions>;
}) {
  const navigate = useNavigate();
  const menu = useMenu();
  const wash = STATE_WASH[state];
  return (
    <Box
      role="listitem"
      data-drop-target={playlist.id}
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          position: "relative",
          display: "grid",
          gridTemplateColumns: COLUMNS,
          alignItems: "center",
          columnGap: 1.25,
          minHeight: 44,
          pl: 1.5,
          pr: 1,
          borderRadius: 1,
          bgcolor: dropping ? ink.raised : (wash ?? "transparent"),
          outline: dropping ? `1px dashed ${ink.textMuted}` : "none",
          outlineOffset: -1,
          transition: `background-color 150ms ${easeOut}`,
          "&:hover": {
            bgcolor: STATE_WASH_HIGH[state] ?? "rgba(232, 236, 243, 0.04)",
          },
        },
        revealSx,
      ]}
    >
      <ButtonBase
        onClick={() => onPlay(playlist)}
        aria-label={`${
          state === "live" ? "Pause" : state === "paused" ? "Resume" : "Play"
        } ${playlist.title}`}
        aria-busy={state === "incoming"}
        sx={{
          position: "absolute",
          inset: 0,
          right: ACTIONS_WIDTH,
          borderRadius: 1,
          ...overlayFocus,
        }}
      />
      <Lamp state={state} />
      <Typography noWrap sx={{ fontWeight: 500, pointerEvents: "none" }}>
        {playlist.title}
      </Typography>
      <Typography
        variant="body2"
        noWrap
        sx={{ color: ink.textMuted, fontVariantNumeric: "tabular-nums", pointerEvents: "none" }}
      >
        {dropping ? "Drop to add tracks" : plural(playlist.tracks.length, "track")}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", pointerEvents: "none" }}>
        {state !== "idle" && (
          <Box component="span" sx={{ ...statusSx, color: STATE_COLOR[state] }}>
            {STATE_LABEL[state]}
          </Box>
        )}
      </Box>
      <Box
        className={menu.open ? "row-reveal is-open" : "row-reveal"}
        sx={{ display: "flex", justifyContent: "flex-end", gap: 0.25 }}
      >
        <Tooltip title="Open playlist">
          <IconButton
            size="small"
            aria-label={`Open ${playlist.title}`}
            onClick={() => navigate(`/playlists/${playlist.id}`)}
          >
            <ArrowOutward fontSize="small" />
          </IconButton>
        </Tooltip>
        <IconButton
          size="small"
          aria-label={`More for ${playlist.title}`}
          aria-haspopup="menu"
          onClick={(event) => menu.openFrom(event.currentTarget)}
        >
          <MoreHoriz fontSize="small" />
        </IconButton>
      </Box>
      <PlaylistMenu
        playlist={playlist}
        state={state}
        menu={menu}
        onPlay={() => onPlay(playlist)}
        onOpen={() => navigate(`/playlists/${playlist.id}`)}
        actions={actions}
      />
    </Box>
  );
}
