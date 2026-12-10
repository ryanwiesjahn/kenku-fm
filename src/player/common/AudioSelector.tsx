import React, { useCallback } from "react";

import AudioFile from "@mui/icons-material/AudioFileRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import TextField from "@mui/material/TextField";

import { ink } from "../../renderer/app/tokens";
import {
  cleanFileName,
  encodeFilePath,
  getDropURL,
} from "../../renderer/common/drop";
import useFileDrop, { FileInfo } from "./useFileDrop";

type AudioSelectorProps = {
  value: string;
  onChange: (value: string) => void;
  onFileName: (name: string) => void;
  autoFocus?: boolean;
};

const formats = ["mp3", "flac", "wav", "ogg", "mp4", "3gp", "webm", "mpeg", "m4a", "aac", "opus"];

/** Where a sound or track comes from: a file on disk or a URL */
export function AudioSelector({
  value,
  onChange,
  onFileName,
  autoFocus,
}: AudioSelectorProps) {
  const onDrop = useCallback(
    (files: FileInfo[]) => {
      const file = files[0];
      if (file) {
        onChange(encodeFilePath(file.path));
        onFileName(cleanFileName(file.name));
      }
    },
    [onChange, onFileName],
  );

  const { rootProps, inputProps, isDragging } = useFileDrop({
    onDrop,
    accept: "audio/*",
    multiple: false,
  });

  function handleURLDrop(event: React.DragEvent<HTMLInputElement>) {
    event.preventDefault();
    const url = getDropURL(event.dataTransfer);
    if (url) onChange(url);
  }

  const warning =
    value && !formats.some((format) => value.toLowerCase().endsWith(format));

  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
      <TextField
        autoFocus={autoFocus}
        label="File or URL"
        placeholder="Choose a file, drop one here or paste a URL"
        size="small"
        fullWidth
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onDrop={handleURLDrop}
        color={warning ? "warning" : undefined}
        slotProps={{ inputLabel: { shrink: true } }}
        helperText={
          warning ? (
            <>
              This may not be a format Kenku FM can play.{" "}
              <Link
                href="https://www.kenku.fm/docs/using-kenku-player"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: "inherit" }}
              >
                Supported formats
              </Link>
            </>
          ) : undefined
        }
      />
      <Button
        variant="outlined"
        startIcon={<AudioFile />}
        {...rootProps}
        sx={{
          flexShrink: 0,
          height: 40,
          ...(isDragging && { borderColor: ink.textMuted, bgcolor: "rgba(232, 236, 243, 0.06)" }),
        }}
      >
        <input {...inputProps} />
        {isDragging ? "Drop it" : "Choose file"}
      </Button>
    </Box>
  );
}
