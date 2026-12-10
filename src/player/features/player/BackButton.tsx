import React from "react";
import { useSelector } from "react-redux";

import Undo from "@mui/icons-material/UndoRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { easeOut, ink, lamp, runningLight } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { usePlay } from "../library/PlayProvider";
import { useSpotifyLibrary } from "../spotify/SpotifyLibraryProvider";

/** Back to the playlist that was on before, started as if played again */
export function BackButton({ showCaption }: { showCaption: boolean }) {
  const { previous, back } = usePlay();
  const library = useSpotifyLibrary();
  const title = useSelector((state: RootState) => {
    const source = previous?.source;
    if (!source) return undefined;
    if (source.type === "spotify") {
      return library.playlistsById[source.playlistId]?.name ?? source.name;
    }
    return state.playlists.playlists.byId[source.playlistId]?.title;
  });
  const disabled = !previous || !title;

  return (
    <ButtonBase
      onClick={back}
      disabled={disabled}
      aria-label={
        disabled ? "Back, nothing played before this" : `Back to ${title}`
      }
      title={disabled ? undefined : `Back to ${title} (B)`}
      sx={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr)",
        columnGap: 1.25,
        alignItems: "center",
        justifyContent: "start",
        height: 52,
        maxWidth: 240,
        minWidth: showCaption ? 160 : 0,
        pl: 1.5,
        pr: 1.75,
        border: `1px solid ${ink.ruleStrong}`,
        borderRadius: 1,
        textAlign: "left",
        transition: `background-color 150ms ${easeOut}, border-color 150ms ${easeOut}`,
        "&:hover": {
          bgcolor: lamp.standbyWash,
          borderColor: "rgba(242, 177, 52, 0.45)",
        },
        "&.Mui-focusVisible": {
          outline: `2px solid ${runningLight}`,
          outlineOffset: 2,
        },
        "&.Mui-disabled": { color: ink.textMuted },
      }}
    >
      <Undo
        fontSize="small"
        sx={{ color: disabled ? lamp.off : lamp.standby }}
      />
      <Box sx={{ minWidth: 0 }}>
        {showCaption && (
          <Box
            component="span"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              fontSize: "0.75rem",
              color: ink.textMuted,
              lineHeight: 1.4,
            }}
          >
            Back to
            <Box
              component="kbd"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 18,
                height: 18,
                px: 0.5,
                border: `1px solid ${ink.ruleStrong}`,
                borderBottomWidth: 2,
                borderRadius: "4px",
                fontFamily: "inherit",
                fontSize: "0.6875rem",
                fontWeight: 500,
              }}
            >
              B
            </Box>
          </Box>
        )}
        <Box
          component="span"
          sx={{
            display: "block",
            fontSize: "0.875rem",
            fontWeight: 600,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color: disabled ? ink.textMuted : ink.text,
          }}
        >
          {disabled ? "Nothing to go back to" : title}
        </Box>
      </Box>
    </ButtonBase>
  );
}
