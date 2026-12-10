import React, { useCallback } from "react";

import ImageIcon from "@mui/icons-material/ImageRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { encodeFilePath, getDropURL } from "../../renderer/common/drop";
import { ink, runningLight } from "../../renderer/app/tokens";
import { backgrounds, isBackground } from "../backgrounds";
import useFileDrop, { FileInfo } from "./useFileDrop";

type ImageSelectorProps = {
  value: string;
  onChange: (value: string) => void;
};

/** A cover: one of the built-in images, or a file or URL of your own */
export function ImageSelector({ value, onChange }: ImageSelectorProps) {
  const custom = isBackground(value) ? "" : value;

  const onDrop = useCallback(
    (files: FileInfo[]) => {
      if (files[0]) onChange(encodeFilePath(files[0].path));
    },
    [onChange],
  );
  const { rootProps, inputProps, isDragging } = useFileDrop({
    onDrop,
    accept: "image/*",
    multiple: false,
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Typography
        id="cover-label"
        variant="body2"
        sx={{ color: ink.textSecondary, fontWeight: 500 }}
      >
        Cover
      </Typography>
      <Box
        role="radiogroup"
        aria-labelledby="cover-label"
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))",
          gap: 1,
          maxHeight: 156,
          overflowY: "auto",
          p: "2px",
        }}
      >
        {Object.entries(backgrounds).map(([key, src]) => {
          const selected = value === key;
          return (
            <ButtonBase
              key={key}
              role="radio"
              aria-checked={selected}
              aria-label={key}
              onClick={() => onChange(key)}
              sx={{
                aspectRatio: "1",
                borderRadius: "4px",
                overflow: "hidden",
                outline: selected ? `2px solid ${ink.text}` : "none",
                outlineOffset: 1,
                "&.Mui-focusVisible": { outline: `2px solid ${runningLight}` },
              }}
            >
              <Box
                component="img"
                src={src}
                alt=""
                loading="lazy"
                sx={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
        {custom && (
          <Box
            component="img"
            src={custom}
            alt=""
            sx={{ width: 40, height: 40, borderRadius: "4px", objectFit: "cover", flexShrink: 0 }}
          />
        )}
        <TextField
          size="small"
          fullWidth
          label="Or your own image"
          placeholder="Paste an image URL"
          autoComplete="off"
          value={custom}
          onChange={(event) => onChange(event.target.value)}
          onDrop={(event: React.DragEvent<HTMLDivElement>) => {
            const url = getDropURL(event.dataTransfer);
            if (url) {
              event.preventDefault();
              onChange(url);
            }
          }}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <Button
          variant="outlined"
          startIcon={<ImageIcon />}
          sx={{ flexShrink: 0, height: 40 }}
          {...rootProps}
        >
          <input {...inputProps} />
          {isDragging ? "Drop it" : "Choose image"}
        </Button>
      </Box>
    </Box>
  );
}
