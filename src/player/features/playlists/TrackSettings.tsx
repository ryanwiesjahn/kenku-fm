import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";

import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";

import { AudioSelector } from "../../common/AudioSelector";
import { editTrack, Track } from "./playlistsSlice";

/** Change a track's file or name. Nothing changes until Save. */
export function TrackSettings({
  track,
  onClose,
}: {
  track: Track | null;
  onClose: () => void;
}) {
  const dispatch = useDispatch();
  const [url, setURL] = useState("");
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (!track) return;
    setURL(track.url);
    setTitle(track.title);
  }, [track]);

  const canSave = Boolean(url.trim() && title.trim());

  return (
    <Dialog
      open={Boolean(track)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      // Keep Space and pointer presses away from the track sorting behind it
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!track || !canSave) return;
          dispatch(editTrack({ id: track.id, url: url.trim(), title: title.trim() }));
          onClose();
        }}
      >
        <DialogTitle sx={{ fontWeight: 600, fontSize: "1.0625rem" }}>
          Edit track
        </DialogTitle>
        <DialogContent
          sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: "8px !important" }}
        >
          <AudioSelector value={url} onChange={setURL} onFileName={setTitle} />
          <TextField
            label="Name"
            size="small"
            fullWidth
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="contained" type="submit" disabled={!canSave}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
