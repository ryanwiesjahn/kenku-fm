import React, { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import Remove from "@mui/icons-material/CloseRounded";
import FileIcon from "@mui/icons-material/AudioFileRounded";
import FolderIcon from "@mui/icons-material/FolderOpenRounded";

import { v4 as uuid } from "uuid";

import { useDispatch } from "react-redux";
import { addTracks, Track } from "./playlistsSlice";
import { addTracksToQueueIfNeeded } from "./playlistPlaybackSlice";
import {
  AudioFile,
  getAudioFilesFromFileList,
  getDroppedAudioFiles,
} from "../../common/audioFiles";
import { cleanFileName, getDropURL } from "../../../renderer/common/drop";
import { ink, lamp } from "../../../renderer/app/tokens";
import { plural } from "../../common/page";

type TrackAddProps = {
  playlistId: string;
  open: boolean;
  onClose: () => void;
};

// webkitdirectory isn't in React's input typings
const folderInputProps = { webkitdirectory: "", directory: "" } as Record<
  string,
  string
>;

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function titleFromURL(url: string) {
  try {
    const name = safeDecode(new URL(url).pathname.split("/").pop() || "");
    const title = cleanFileName(name);
    return title || url;
  } catch {
    return url;
  }
}

export function TrackAdd({ playlistId, open, onClose }: TrackAddProps) {
  const dispatch = useDispatch();

  const [tracks, setTracks] = useState<AudioFile[]>([]);
  const [url, setURL] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setTracks([]);
      setURL("");
      setIsDragging(false);
      dragDepth.current = 0;
    }
  }, [open]);

  function appendTracks(newTracks: AudioFile[]) {
    if (newTracks.length > 0) {
      setTracks((prev) => [...prev, ...newTracks]);
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.target.files) {
      appendTracks(getAudioFilesFromFileList(event.target.files));
    }
    event.target.value = "";
  }

  function handleDragEnter(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  async function handleDrop(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    try {
      appendTracks(await getDroppedAudioFiles(event.dataTransfer));
    } catch (error) {
      console.error("Unable to read dropped files", error);
    }
  }

  function handleURLDrop(event: React.DragEvent<HTMLInputElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = 0;
    setIsDragging(false);
    const droppedURL = getDropURL(event.dataTransfer);
    if (droppedURL) {
      setURL(droppedURL);
    }
  }

  function handleAddURL() {
    const trimmed = url.trim();
    if (trimmed) {
      appendTracks([
        { id: uuid(), url: trimmed, title: titleFromURL(trimmed) },
      ]);
      setURL("");
    }
  }

  function handleURLKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddURL();
    }
  }

  function handleTitleChange(id: string, title: string) {
    setTracks((prev) =>
      prev.map((track) => (track.id === id ? { ...track, title } : track)),
    );
  }

  function handleRemove(id: string) {
    setTracks((prev) => prev.filter((track) => track.id !== id));
  }

  // Include a URL that was typed but not explicitly added
  const pendingURL = url.trim();
  const toAdd = [...tracks];
  if (pendingURL) {
    toAdd.push({
      id: uuid(),
      url: pendingURL,
      title: titleFromURL(pendingURL),
    });
  }
  const canSubmit =
    toAdd.length > 0 && toAdd.every((track) => track.title.trim());

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    const finalTracks: Track[] = toAdd.map((track) => ({
      ...track,
      title: track.title.trim(),
    }));
    dispatch(addTracks({ tracks: finalTracks, playlistId }));
    dispatch(
      addTracksToQueueIfNeeded({
        playlistId,
        trackIds: finalTracks.map((track) => track.id),
      }),
    );
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      // Keep Space and pointer presses away from the track sorting behind it
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 600, fontSize: "1.0625rem" }}>
          Add tracks
        </DialogTitle>
        <DialogContent
          sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "8px !important" }}
        >
          <Box
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
              p: 1.5,
              border: "1px dashed",
              borderColor: isDragging ? ink.textMuted : ink.ruleStrong,
              borderRadius: 1,
              bgcolor: isDragging ? ink.raised : "transparent",
            }}
          >
            <Button
              variant="outlined"
              startIcon={<FileIcon />}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose files
            </Button>
            <Button
              variant="outlined"
              startIcon={<FolderIcon />}
              onClick={() => folderInputRef.current?.click()}
            >
              Choose a folder
            </Button>
            <Typography
              variant="body2"
              sx={{ color: ink.textSecondary, pointerEvents: "none", ml: 0.5 }}
            >
              {isDragging ? "Drop to add them" : "or drop files and folders here"}
            </Typography>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              hidden
              onChange={handleInputChange}
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              hidden
              onChange={handleInputChange}
              {...folderInputProps}
            />
          </Box>
          <Box sx={{ display: "flex", gap: 1 }}>
            <TextField
              label="Or add from a URL"
              placeholder="https://…"
              size="small"
              fullWidth
              autoComplete="off"
              value={url}
              onChange={(event) => setURL(event.target.value)}
              onKeyDown={handleURLKeyDown}
              onDrop={handleURLDrop}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button
              variant="outlined"
              disabled={!pendingURL}
              onClick={handleAddURL}
              sx={{ flexShrink: 0, height: 40 }}
            >
              Add URL
            </Button>
          </Box>
          {tracks.length > 0 && (
            <Box>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  pb: 0.5,
                  borderBottom: `1px solid ${ink.rule}`,
                }}
              >
                <Typography variant="body2" sx={{ color: ink.textSecondary, fontWeight: 500 }}>
                  {plural(tracks.length, "track")} to add. Names can be changed here.
                </Typography>
                <Button size="small" onClick={() => setTracks([])}>
                  Clear
                </Button>
              </Box>
              <Box sx={{ maxHeight: 280, overflowY: "auto", py: 0.5 }}>
                {tracks.map((track) => (
                  <Box
                    key={track.id}
                    sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                  >
                    <InputBase
                      fullWidth
                      autoComplete="off"
                      value={track.title}
                      error={!track.title.trim()}
                      onChange={(event) =>
                        handleTitleChange(track.id, event.target.value)
                      }
                      inputProps={{ "aria-label": "Track name" }}
                      title={safeDecode(track.url)}
                      sx={{
                        fontSize: "0.875rem",
                        px: 1,
                        height: 34,
                        borderRadius: "4px",
                        "&:hover": { bgcolor: ink.raised },
                        "&.Mui-focused": { bgcolor: ink.raised, outline: `1px solid ${ink.ruleStrong}` },
                        "&.Mui-error": { outline: `1px solid ${lamp.stop}` },
                      }}
                    />
                    <IconButton
                      size="small"
                      aria-label={`Don't add ${track.title}`}
                      onClick={() => handleRemove(track.id)}
                    >
                      <Remove fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="contained" disabled={!canSubmit} type="submit">
            {toAdd.length > 1 ? `Add ${toAdd.length} tracks` : "Add track"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
