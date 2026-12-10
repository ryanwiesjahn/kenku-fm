import React, { useEffect, useState } from "react";
import { useDispatch, useStore } from "react-redux";

import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import { destructiveMenuItem } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { ImageSelector } from "../../common/ImageSelector";
import { ConfirmDialog, plural } from "../../common/page";
import { MenuController } from "../../common/useMenu";
import { PlayState } from "../library/PlayProvider";
import { playPause, stopTrack } from "./playlistPlaybackSlice";
import { editPlaylist, Playlist, removePlaylist } from "./playlistsSlice";

/**
 * Edit and delete for a local playlist, shared by the list and the
 * playlist page. Render `dialogs` once on the page.
 */
export function usePlaylistActions({ afterDelete }: { afterDelete?: () => void } = {}) {
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const [editing, setEditing] = useState<Playlist | null>(null);
  const [deleting, setDeleting] = useState<Playlist | null>(null);

  function confirmDelete(playlist: Playlist) {
    // Don't leave the player holding tracks that are gone
    if (store.getState().playlistPlayback.queue?.playlistId === playlist.id) {
      dispatch(playPause(false));
      dispatch(stopTrack());
    }
    dispatch(removePlaylist(playlist.id));
    afterDelete?.();
  }

  const dialogs = (
    <>
      <PlaylistDialog playlist={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title ?? ""}”?`}
        confirm="Delete playlist"
        onConfirm={() => deleting && confirmDelete(deleting)}
        onClose={() => setDeleting(null)}
      >
        Its {plural(deleting?.tracks.length ?? 0, "track")} will be removed
        from Kenku FM. The audio files on your computer stay where they are.
      </ConfirmDialog>
    </>
  );

  return { edit: setEditing, remove: setDeleting, dialogs };
}

export type PlaylistActions = ReturnType<typeof usePlaylistActions>;

export function PlaylistMenu({
  playlist,
  state,
  menu,
  onPlay,
  onOpen,
  actions,
}: {
  playlist: Playlist;
  state: PlayState;
  menu: MenuController;
  onPlay: () => void;
  /** Leave out on the playlist's own page */
  onOpen?: () => void;
  actions: PlaylistActions;
}) {
  const act = (action: () => void) => () => {
    menu.close();
    action();
  };
  return (
    <Menu
      {...menu.menuProps}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <MenuItem onClick={act(onPlay)} disabled={state === "incoming"}>
        {state === "incoming"
          ? "Starting…"
          : state === "live"
            ? "Pause"
            : state === "paused"
              ? "Resume"
              : "Play"}
      </MenuItem>
      {onOpen && <MenuItem onClick={act(onOpen)}>Open playlist</MenuItem>}
      <MenuItem onClick={act(() => actions.edit(playlist))}>
        Rename or change cover…
      </MenuItem>
      <MenuItem onClick={act(() => navigator.clipboard.writeText(playlist.id))}>
        Copy ID
      </MenuItem>
      <Divider />
      <MenuItem
        onClick={act(() => actions.remove(playlist))}
        sx={destructiveMenuItem}
      >
        Delete playlist…
      </MenuItem>
    </Menu>
  );
}

/** Name and cover. Nothing changes until Save. */
function PlaylistDialog({
  playlist,
  onClose,
}: {
  playlist: Playlist | null;
  onClose: () => void;
}) {
  const dispatch = useDispatch();
  const [title, setTitle] = useState("");
  const [background, setBackground] = useState("");

  useEffect(() => {
    if (!playlist) return;
    setTitle(playlist.title);
    setBackground(playlist.background);
  }, [playlist]);

  return (
    <Dialog
      open={Boolean(playlist)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!playlist || !title.trim()) return;
          dispatch(editPlaylist({ id: playlist.id, title: title.trim(), background }));
          onClose();
        }}
      >
        <DialogTitle sx={{ fontWeight: 600, fontSize: "1.0625rem" }}>
          Edit playlist
        </DialogTitle>
        <DialogContent
          sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: "8px !important" }}
        >
          <TextField
            autoFocus
            label="Name"
            size="small"
            fullWidth
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <ImageSelector value={background} onChange={setBackground} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="contained" type="submit" disabled={!title.trim()}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
