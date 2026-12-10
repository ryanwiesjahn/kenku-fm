import React, { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Add Tracks</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Box
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            sx={{
              p: 2,
              mb: 1,
              border: "1px dashed",
              borderColor: isDragging ? "primary.main" : "divider",
              borderRadius: 1,
              bgcolor: isDragging ? "action.hover" : undefined,
              textAlign: "center",
            }}
          >
            <Typography
              variant="caption"
              component="p"
              sx={{ mb: 1, pointerEvents: "none" }}
            >
              {isDragging
                ? "Drop the tracks here..."
                : "Drag and drop audio files or folders here"}
            </Typography>
            <Stack direction="row" spacing={1} justifyContent="center">
              <Button
                size="small"
                startIcon={<FileIcon />}
                onClick={() => fileInputRef.current?.click()}
              >
                Select Files
              </Button>
              <Button
                size="small"
                startIcon={<FolderIcon />}
                onClick={() => folderInputRef.current?.click()}
              >
                Select Folder
              </Button>
            </Stack>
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
          <Stack direction="row" alignItems="flex-end" spacing={1}>
            <TextField
              margin="dense"
              id="url"
              label="Or add from URL"
              placeholder="https://..."
              fullWidth
              variant="standard"
              autoComplete="off"
              InputLabelProps={{
                shrink: true,
              }}
              value={url}
              onChange={(event) => setURL(event.target.value)}
              onKeyDown={handleURLKeyDown}
              onDrop={handleURLDrop}
            />
            <Button
              size="small"
              disabled={!pendingURL}
              onClick={handleAddURL}
              sx={{ mb: 1 }}
            >
              Add
            </Button>
          </Stack>
          {tracks.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography variant="subtitle2">
                  {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
                </Typography>
                <Button size="small" onClick={() => setTracks([])}>
                  Clear
                </Button>
              </Stack>
              <Box sx={{ maxHeight: 280, overflowY: "auto", pr: 1 }}>
                {tracks.map((track) => (
                  <Stack
                    key={track.id}
                    direction="row"
                    alignItems="center"
                    spacing={1}
                  >
                    <TextField
                      margin="dense"
                      fullWidth
                      variant="standard"
                      autoComplete="off"
                      value={track.title}
                      error={!track.title.trim()}
                      onChange={(event) =>
                        handleTitleChange(track.id, event.target.value)
                      }
                      inputProps={{ "aria-label": "Track name" }}
                      title={safeDecode(track.url)}
                    />
                    <IconButton
                      size="small"
                      aria-label="Remove track"
                      onClick={() => handleRemove(track.id)}
                    >
                      <Remove fontSize="small" />
                    </IconButton>
                  </Stack>
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button disabled={!canSubmit} type="submit">
            {toAdd.length > 1 ? `Add ${toAdd.length} Tracks` : "Add"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
