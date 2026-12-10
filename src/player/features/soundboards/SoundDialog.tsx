import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { v4 as uuid } from "uuid";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";

import { AudioSelector } from "../../common/AudioSelector";
import { addSound, editSound, Sound } from "./soundboardsSlice";

const DEFAULT_FADE = 100;

function msValue(text: string) {
  const value = Number.parseInt(text, 10);
  return Number.isNaN(value) || value < 0 ? 0 : value;
}

/**
 * Add a sound to a board, or edit one. Nothing changes until Save, so
 * Cancel is a real way out.
 */
export function SoundDialog({
  open,
  soundboardId,
  sound,
  onClose,
}: {
  open: boolean;
  soundboardId: string;
  /** Leave out to add a new sound */
  sound?: Sound;
  onClose: () => void;
}) {
  const dispatch = useDispatch();
  const [url, setURL] = useState("");
  const [title, setTitle] = useState("");
  const [loop, setLoop] = useState(false);
  const [fadeIn, setFadeIn] = useState(String(DEFAULT_FADE));
  const [fadeOut, setFadeOut] = useState(String(DEFAULT_FADE));

  useEffect(() => {
    if (!open) return;
    setURL(sound?.url ?? "");
    setTitle(sound?.title ?? "");
    setLoop(sound?.loop ?? false);
    setFadeIn(String(sound?.fadeIn ?? DEFAULT_FADE));
    setFadeOut(String(sound?.fadeOut ?? DEFAULT_FADE));
  }, [open, sound]);

  const canSave = Boolean(url.trim() && title.trim());

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    const fields = {
      url: url.trim(),
      title: title.trim(),
      loop,
      fadeIn: msValue(fadeIn),
      fadeOut: msValue(fadeOut),
    };
    if (sound) {
      dispatch(editSound({ id: sound.id, ...fields }));
    } else {
      dispatch(
        addSound({
          sound: { id: uuid(), volume: 1, ...fields },
          soundboardId,
        }),
      );
    }
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      // Keep Space and pointer presses away from the pad sorting behind it
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: "1.0625rem" }}>
          {sound ? "Edit sound" : "Add a sound"}
        </DialogTitle>
        <DialogContent
          sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: "8px !important" }}
        >
          <AudioSelector
            autoFocus={!sound}
            value={url}
            onChange={setURL}
            onFileName={(name) => setTitle((current) => current || name)}
          />
          <TextField
            label="Name"
            size="small"
            fullWidth
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <TextField
              label="Fade in"
              size="small"
              fullWidth
              value={fadeIn}
              onChange={(event) => setFadeIn(event.target.value.replace(/\D/g, ""))}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { inputMode: "numeric" },
                input: { endAdornment: <InputAdornment position="end">ms</InputAdornment> },
              }}
            />
            <TextField
              label="Fade out"
              size="small"
              fullWidth
              value={fadeOut}
              onChange={(event) => setFadeOut(event.target.value.replace(/\D/g, ""))}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { inputMode: "numeric" },
                input: { endAdornment: <InputAdornment position="end">ms</InputAdornment> },
              }}
            />
          </Box>
          <FormControlLabel
            control={
              <Switch checked={loop} onChange={(event) => setLoop(event.target.checked)} />
            }
            label="Loop until stopped"
            sx={{ ml: -1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="contained" type="submit" disabled={!canSave}>
            {sound ? "Save" : "Add sound"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
