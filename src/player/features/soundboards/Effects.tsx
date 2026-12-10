import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { v4 as uuid } from "uuid";

import Add from "@mui/icons-material/AddRounded";
import ChevronRight from "@mui/icons-material/ChevronRightRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Shuffle from "@mui/icons-material/ShuffleRounded";
import Stop from "@mui/icons-material/StopRounded";
import UnfoldLess from "@mui/icons-material/UnfoldLessRounded";
import UnfoldMore from "@mui/icons-material/UnfoldMoreRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { destructiveMenuItem, easeOut, ink, lamp } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { getRandomBackground } from "../../backgrounds";
import { AudioFile, Directories } from "../../common/audioFiles";
import { NameDialog } from "../../common/NameDialog";
import {
  ConfirmDialog,
  DropOverlay,
  EmptyState,
  HeaderActions,
  idleHover,
  overlayFocus,
  Page,
  PageHeader,
  placeNameSx,
  plural,
  revealSx,
  SearchField,
  statusSx,
} from "../../common/page";
import { SortableEntry, SortableList } from "../../common/Sortable";
import { useDropTargets } from "../../common/useDropTargets";
import { useMenu } from "../../common/useMenu";
import { useStoredState } from "../spotify/SpotifyCommon";
import { Lamp } from "../library/Lamp";
import { SoundDialog } from "./SoundDialog";
import { PAD_HEIGHT, SoundPad } from "./SoundPad";
import {
  addSoundboard,
  addSounds,
  editSoundboard,
  moveSound,
  moveSoundboard,
  removeSound,
  removeSoundboard,
  restoreSound,
  Sound,
  Soundboard,
} from "./soundboardsSlice";

const COLLAPSED_KEY = "effects.collapsedBoards";
const INDENT = 30;

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

function asSounds(files: AudioFile[]): Sound[] {
  return files.map((file) => ({
    ...file,
    loop: false,
    volume: 1,
    fadeIn: 100,
    fadeOut: 100,
  }));
}

type EffectsProps = {
  onPlay: (sound: Sound) => void;
  onStop: (id: string) => void;
};

/**
 * Every soundboard on one page, each a folding section of pads. A pad fires
 * its sound in one click, over whatever music is playing.
 */
export function Effects({ onPlay, onStop }: EffectsProps) {
  const dispatch = useDispatch();
  const { soundboardId } = useParams();
  const soundboards = useSelector((state: RootState) => state.soundboards);
  const playing = useSelector(
    (state: RootState) => state.soundboardPlayback.playback,
  );
  const boards = soundboards.soundboards.allIds
    .map((id) => soundboards.soundboards.byId[id])
    .filter(Boolean);

  const [collapsed, setCollapsed] = useStoredState<string[]>(
    COLLAPSED_KEY,
    [],
    isStringList,
  );
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Soundboard | null>(null);
  const [deleting, setDeleting] = useState<Soundboard | null>(null);
  const [soundDialog, setSoundDialog] = useState<{
    soundboardId: string;
    sound?: Sound;
  } | null>(null);
  const [removed, setRemoved] = useState<{
    sound: Sound;
    soundboardId: string;
    index: number;
  } | null>(null);

  // ⌘K finds a sound
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Opened at a board (the sidebar, a link): open it and bring it into view
  useEffect(() => {
    if (!soundboardId) return;
    if (collapsed.includes(soundboardId)) {
      setCollapsed(collapsed.filter((id) => id !== soundboardId));
    }
    requestAnimationFrame(() =>
      document
        .getElementById(`board-${soundboardId}`)
        ?.scrollIntoView({ block: "start" }),
    );
    // Only when the route changes
  }, [soundboardId]);

  const search = query.trim().toLowerCase();
  const matches = useCallback(
    (board: Soundboard, sound: Sound) =>
      !search ||
      sound.title.toLowerCase().includes(search) ||
      board.title.toLowerCase().includes(search),
    [search],
  );
  const shown = useMemo(
    () =>
      boards
        .map((board) => ({
          board,
          sounds: board.sounds
            .map((id) => soundboards.sounds[id])
            .filter((sound) => sound && matches(board, sound)),
        }))
        .filter(({ sounds }) => !search || sounds.length > 0),
    [boards, soundboards.sounds, matches, search],
  );

  const playingIds = Object.keys(playing);

  function stopAll() {
    for (const id of playingIds) onStop(id);
  }

  function handleSearchKey(event: React.KeyboardEvent) {
    if (event.key === "Enter") {
      const first = shown[0]?.sounds[0];
      if (first) {
        event.preventDefault();
        if (first.id in playing) onStop(first.id);
        else onPlay(first);
      }
    } else if (event.key === "Escape") {
      setQuery("");
      searchRef.current?.blur();
    }
  }

  function createBoard(title: string, sounds: Sound[] = []) {
    const id = uuid();
    dispatch(
      addSoundboard({ id, title, background: getRandomBackground(), sounds: [] }),
    );
    if (sounds.length > 0) dispatch(addSounds({ sounds, soundboardId: id }));
    return id;
  }

  const { over, handlers } = useDropTargets(
    (directories: Directories, target: string | null) => {
      const all = Object.values(directories);
      if (target) {
        const sounds = asSounds(all.flatMap((directory) => directory.audioFiles));
        if (sounds.length > 0) {
          dispatch(addSounds({ sounds, soundboardId: target }));
        }
        return;
      }
      // Each folder becomes a board; loose files make one together
      for (const directory of all) {
        if (directory.audioFiles.length === 0) continue;
        createBoard(
          directory.path === "/" ? "New soundboard" : directory.name,
          asSounds(directory.audioFiles),
        );
      }
    },
  );

  function removeWithUndo(board: Soundboard, sound: Sound) {
    if (sound.id in playing) onStop(sound.id);
    const index = board.sounds.indexOf(sound.id);
    dispatch(removeSound({ soundId: sound.id, soundboardId: board.id }));
    setRemoved({ sound, soundboardId: board.id, index });
  }

  function deleteBoard(board: Soundboard) {
    for (const id of board.sounds) if (id in playing) onStop(id);
    dispatch(removeSoundboard(board.id));
  }

  const boardProps = {
    playing,
    filtering: Boolean(search),
    onPlay,
    onStop,
    onAddSound: (board: Soundboard) => setSoundDialog({ soundboardId: board.id }),
    onEditSound: (board: Soundboard, sound: Sound) =>
      setSoundDialog({ soundboardId: board.id, sound }),
    onRemoveSound: removeWithUndo,
    onRename: setRenaming,
    onDelete: setDeleting,
  };

  return (
    <Page {...handlers}>
      <PageHeader title="Effects" hideTitleBelow={700}>
        <SearchField
          inputRef={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleSearchKey}
          placeholder="Find a sound"
          inputProps={{ "aria-label": "Find a sound" }}
        />
        <HeaderActions>
          {playingIds.length > 0 && (
            <Button
              variant="outlined"
              startIcon={<Stop />}
              onClick={stopAll}
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              Stop all{playingIds.length > 1 ? ` (${playingIds.length})` : ""}
            </Button>
          )}
          {boards.length > 1 && (
            <>
              <Tooltip title="Expand all">
                <IconButton aria-label="Expand all boards" onClick={() => setCollapsed([])}>
                  <UnfoldMore fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Collapse all">
                <IconButton
                  aria-label="Collapse all boards"
                  onClick={() => setCollapsed(boards.map((board) => board.id))}
                >
                  <UnfoldLess fontSize="small" />
                </IconButton>
              </Tooltip>
            </>
          )}
          <Button variant="outlined" startIcon={<Add />} onClick={() => setCreating(true)}>
            New soundboard
          </Button>
        </HeaderActions>
      </PageHeader>

      {boards.length === 0 ? (
        <EmptyState
          title="No effects yet"
          actions={
            <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)}>
              New soundboard
            </Button>
          }
        >
          Effects are sounds you fire over the music: a door slam, thunder, a
          tavern crowd on loop. Make a soundboard to hold them, or drop folders
          of audio files here and each folder becomes a board.
        </EmptyState>
      ) : shown.length === 0 ? (
        <Typography variant="body2" sx={{ color: ink.textSecondary, py: 6 }}>
          No sound or soundboard matches “{query.trim()}”.
        </Typography>
      ) : (
        <Box sx={{ pt: 1 }}>
          {shown.map(({ board, sounds }, index) => (
            <Board
              key={board.id}
              board={board}
              sounds={sounds}
              open={Boolean(search) || !collapsed.includes(board.id)}
              dropping={over === board.id}
              first={index === 0}
              last={index === shown.length - 1}
              onToggle={() =>
                setCollapsed(
                  collapsed.includes(board.id)
                    ? collapsed.filter((id) => id !== board.id)
                    : [...collapsed, board.id],
                )
              }
              onMove={(direction) => {
                const ids = soundboards.soundboards.allIds;
                const at = ids.indexOf(board.id);
                const neighbour = ids[at + direction];
                if (neighbour) {
                  dispatch(moveSoundboard({ active: board.id, over: neighbour }));
                }
              }}
              {...boardProps}
            />
          ))}
        </Box>
      )}

      <DropOverlay
        open={over === null}
        label="Drop to make soundboards"
        detail="Each folder becomes a soundboard. To add sounds to a board you already have, drop them on it."
      />

      <NameDialog
        open={creating}
        title="New soundboard"
        label="Name"
        submit="Create"
        onSubmit={(title) => createBoard(title)}
        onClose={() => setCreating(false)}
      />
      <NameDialog
        open={Boolean(renaming)}
        title="Rename soundboard"
        label="Name"
        initial={renaming?.title}
        submit="Rename"
        onSubmit={(title) =>
          renaming && dispatch(editSoundboard({ id: renaming.id, title }))
        }
        onClose={() => setRenaming(null)}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title ?? ""}”?`}
        confirm="Delete soundboard"
        onConfirm={() => deleting && deleteBoard(deleting)}
        onClose={() => setDeleting(null)}
      >
        Its {plural(deleting?.sounds.length ?? 0, "sound")} will be removed
        from Kenku FM. The audio files on your computer stay where they are.
      </ConfirmDialog>
      <SoundDialog
        open={Boolean(soundDialog)}
        soundboardId={soundDialog?.soundboardId ?? ""}
        sound={soundDialog?.sound}
        onClose={() => setSoundDialog(null)}
      />
      <Snackbar
        open={Boolean(removed)}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setRemoved(null);
        }}
        message={removed ? `Removed “${removed.sound.title}”` : ""}
        // The player bar has the bottom of the window
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => {
              if (removed) dispatch(restoreSound(removed));
              setRemoved(null);
            }}
          >
            Undo
          </Button>
        }
      />
    </Page>
  );
}

function Board({
  board,
  sounds,
  open,
  dropping,
  first,
  last,
  filtering,
  playing,
  onToggle,
  onMove,
  onPlay,
  onStop,
  onAddSound,
  onEditSound,
  onRemoveSound,
  onRename,
  onDelete,
}: {
  board: Soundboard;
  sounds: Sound[];
  open: boolean;
  dropping: boolean;
  first: boolean;
  last: boolean;
  filtering: boolean;
  playing: Record<string, unknown>;
  onToggle: () => void;
  onMove: (direction: -1 | 1) => void;
  onPlay: (sound: Sound) => void;
  onStop: (id: string) => void;
  onAddSound: (board: Soundboard) => void;
  onEditSound: (board: Soundboard, sound: Sound) => void;
  onRemoveSound: (board: Soundboard, sound: Sound) => void;
  onRename: (board: Soundboard) => void;
  onDelete: (board: Soundboard) => void;
}) {
  const dispatch = useDispatch();
  const menu = useMenu();
  const live = board.sounds.filter((id) => id in playing).length;
  const total = board.sounds.length;

  function playRandom() {
    if (sounds.length === 0) return;
    onPlay(sounds[Math.floor(Math.random() * sounds.length)]);
  }

  const act = (action: () => void) => () => {
    menu.close();
    action();
  };

  const padProps = (sound: Sound) => ({
    sound,
    onPlay,
    onStop,
    onEdit: (edited: Sound) => onEditSound(board, edited),
    onRemove: (removed: Sound) => onRemoveSound(board, removed),
  });

  return (
    <Box
      component="section"
      id={`board-${board.id}`}
      aria-labelledby={`board-title-${board.id}`}
      data-drop-target={board.id}
      sx={{
        position: "relative",
        py: 0.5,
        borderBottom: `1px solid ${ink.rule}`,
        scrollMarginTop: 96,
        borderRadius: 1,
        outline: dropping ? `1px dashed ${ink.textMuted}` : "none",
        outlineOffset: -1,
        bgcolor: dropping ? ink.raised : "transparent",
        transition: `background-color 150ms ${easeOut}`,
      }}
    >
      <Box
        onContextMenu={menu.onContextMenu}
        sx={[
          {
            position: "relative",
            display: "grid",
            gridTemplateColumns: "18px 14px minmax(0, 1fr) auto",
            alignItems: "center",
            columnGap: 1.25,
            minHeight: 44,
            pl: 1,
            pr: 1,
            borderRadius: 1,
            transition: `background-color 150ms ${easeOut}`,
            "&:hover": { bgcolor: idleHover },
          },
          revealSx,
        ]}
      >
        <ButtonBase
          onClick={onToggle}
          aria-expanded={open}
          aria-label={`${board.title}, ${plural(total, "sound")}`}
          disabled={filtering}
          sx={{ position: "absolute", inset: 0, borderRadius: 1, ...overlayFocus }}
        />
        <ChevronRight
          fontSize="small"
          sx={{
            color: ink.textMuted,
            pointerEvents: "none",
            transform: open ? "rotate(90deg)" : "none",
            transition: `transform 200ms ${easeOut}`,
          }}
        />
        <Lamp state={live > 0 ? "live" : "idle"} hidden={open || live === 0} />
        <Box
          sx={{ display: "flex", alignItems: "baseline", gap: 1.5, minWidth: 0, pointerEvents: "none" }}
        >
          <Typography id={`board-title-${board.id}`} component="h2" noWrap sx={placeNameSx}>
            {board.title}
          </Typography>
          <Typography variant="body2" noWrap sx={{ color: ink.textMuted, flexShrink: 0 }}>
            {dropping ? "Drop to add sounds here" : plural(total, "sound")}
          </Typography>
          {!open && live > 0 && (
            <Box component="span" sx={{ ...statusSx, color: lamp.go }}>
              {live} playing
            </Box>
          )}
        </Box>
        <Box
          className={menu.open ? "row-reveal is-open" : "row-reveal"}
          sx={{ position: "relative", display: "flex", gap: 0.25 }}
        >
          <Tooltip title="Play a random sound">
            <span>
              <IconButton
                size="small"
                aria-label={`Play a random sound from ${board.title}`}
                disabled={sounds.length === 0}
                onClick={playRandom}
              >
                <Shuffle fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Add a sound">
            <IconButton
              size="small"
              aria-label={`Add a sound to ${board.title}`}
              onClick={() => onAddSound(board)}
            >
              <Add fontSize="small" />
            </IconButton>
          </Tooltip>
          <IconButton
            size="small"
            aria-label={`More for ${board.title}`}
            aria-haspopup="menu"
            onClick={(event) => menu.openFrom(event.currentTarget)}
          >
            <MoreHoriz fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      <Menu {...menu.menuProps}>
        <MenuItem onClick={act(onToggle)} disabled={filtering}>
          {open ? "Collapse" : "Expand"}
        </MenuItem>
        <MenuItem onClick={act(playRandom)} disabled={sounds.length === 0}>
          Play a random sound
        </MenuItem>
        <MenuItem onClick={act(() => onAddSound(board))}>Add a sound…</MenuItem>
        <MenuItem onClick={act(() => onRename(board))}>Rename…</MenuItem>
        <MenuItem onClick={act(() => onMove(-1))} disabled={first || filtering}>
          Move up
        </MenuItem>
        <MenuItem onClick={act(() => onMove(1))} disabled={last || filtering}>
          Move down
        </MenuItem>
        <MenuItem onClick={act(() => navigator.clipboard.writeText(board.id))}>
          Copy ID
        </MenuItem>
        <Divider />
        <MenuItem onClick={act(() => onDelete(board))} sx={destructiveMenuItem}>
          Delete soundboard…
        </MenuItem>
      </Menu>

      {open && (
        <Box
          sx={{
            position: "relative",
            pl: `${INDENT}px`,
            pr: 1,
            pt: 0.5,
            pb: 1.5,
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              bottom: 12,
              left: 16,
              width: "1px",
              bgcolor: ink.ruleStrong,
            },
          }}
        >
          {sounds.length === 0 ? (
            <ButtonBase
              onClick={() => onAddSound(board)}
              sx={{
                width: "100%",
                maxWidth: 420,
                height: PAD_HEIGHT,
                justifyContent: "flex-start",
                gap: 1,
                px: 1.5,
                border: `1px dashed ${ink.ruleStrong}`,
                borderRadius: 1,
                color: ink.textSecondary,
                fontSize: "0.875rem",
                transition: `border-color 150ms ${easeOut}, color 150ms ${easeOut}`,
                "&:hover": { borderColor: ink.textMuted, color: ink.text },
                ...overlayFocus,
              }}
            >
              <Add fontSize="small" />
              Add a sound, or drop audio files here
            </ButtonBase>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(188px, 1fr))",
                gap: 1,
              }}
            >
              {filtering ? (
                sounds.map((sound) => <SoundPad key={sound.id} {...padProps(sound)} />)
              ) : (
                <SortableList
                  ids={board.sounds}
                  layout="grid"
                  onMove={(active, over) =>
                    dispatch(moveSound({ soundboardId: board.id, active, over }))
                  }
                  renderOverlay={(id) => {
                    const sound = sounds.find((item) => item.id === id);
                    return sound ? <SoundPad {...padProps(sound)} /> : null;
                  }}
                >
                  {sounds.map((sound) => (
                    <SortableEntry key={sound.id} id={sound.id}>
                      <SoundPad {...padProps(sound)} />
                    </SortableEntry>
                  ))}
                </SortableList>
              )}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
