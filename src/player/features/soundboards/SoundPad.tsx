import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Repeat from "@mui/icons-material/RepeatRounded";
import VolumeDown from "@mui/icons-material/VolumeDownRounded";
import VolumeOff from "@mui/icons-material/VolumeOffRounded";
import VolumeUp from "@mui/icons-material/VolumeUpRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import Slider from "@mui/material/Slider";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { destructiveMenuItem, easeOut, ink, lamp } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { overlayFocus, revealSx, statusSx } from "../../common/page";
import { useMenu } from "../../common/useMenu";
import { Lamp } from "../library/Lamp";
import { editSound, Sound } from "./soundboardsSlice";

export const PAD_HEIGHT = 76;

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/**
 * One sound on a board. The whole pad fires it, and fires stop while it
 * plays. A green fill runs across a one-shot as it plays; a loop stays lit
 * until stopped.
 */
export function SoundPad({
  sound,
  onPlay,
  onStop,
  onEdit,
  onRemove,
}: {
  sound: Sound;
  onPlay: (sound: Sound) => void;
  onStop: (id: string) => void;
  onEdit: (sound: Sound) => void;
  onRemove: (sound: Sound) => void;
}) {
  const dispatch = useDispatch();
  const playback = useSelector(
    (state: RootState) => state.soundboardPlayback.playback[sound.id],
  );
  const playing = Boolean(playback);
  const menu = useMenu();
  const [volumeAnchor, setVolumeAnchor] = useState<HTMLElement | null>(null);

  const progress =
    playback && playback.duration > 0
      ? Math.min(playback.progress / playback.duration, 1)
      : 0;
  const remaining = playback ? playback.duration - playback.progress : 0;

  function toggle() {
    if (playing) onStop(sound.id);
    else onPlay(sound);
  }

  const actionsOpen = menu.open || Boolean(volumeAnchor);
  const VolumeIcon =
    sound.volume === 0 ? VolumeOff : sound.volume < 0.5 ? VolumeDown : VolumeUp;

  return (
    <Box
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          position: "relative",
          height: PAD_HEIGHT,
          borderRadius: 1,
          border: "1px solid",
          borderColor: playing ? lamp.go : ink.rule,
          bgcolor: playing ? lamp.goWash : ink.raised,
          overflow: "hidden",
          transition: `background-color 150ms ${easeOut}, border-color 150ms ${easeOut}`,
          "&:hover": {
            bgcolor: playing ? lamp.goWashHigh : ink.raisedHigh,
            borderColor: playing ? lamp.go : ink.ruleStrong,
          },
        },
        revealSx,
      ]}
    >
      {playing && !sound.loop && (
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            transformOrigin: "left",
            transform: `scaleX(${progress})`,
            bgcolor: lamp.goWashHigh,
            transition: "transform 1s linear",
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}
        />
      )}
      <ButtonBase
        onClick={toggle}
        aria-label={`${playing ? "Stop" : "Play"} ${sound.title}`}
        aria-pressed={playing}
        sx={{ position: "absolute", inset: 0, borderRadius: 1, ...overlayFocus }}
      />
      <Box
        sx={{
          position: "relative",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          pt: 1.25,
          pb: 0.75,
          pl: 1.5,
          pr: 0.75,
          pointerEvents: "none",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, pr: 0.75 }}>
          <Box sx={{ pt: "6px" }}>
            <Lamp state={playing ? "live" : "idle"} size={8} />
          </Box>
          <Typography
            title={sound.title}
            sx={{
              fontWeight: 600,
              fontSize: "0.875rem",
              lineHeight: 1.35,
              display: "-webkit-box",
              WebkitLineClamp: 1,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              wordBreak: "break-word",
            }}
          >
            {sound.title}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", minHeight: 28 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              flex: 1,
              minWidth: 0,
              pl: "16px",
            }}
          >
            {sound.loop ? (
              <>
                <Repeat sx={{ fontSize: 14, color: playing ? lamp.go : ink.textMuted }} />
                <Box
                  component="span"
                  sx={{ ...statusSx, color: playing ? lamp.go : ink.textMuted }}
                >
                  Loop
                </Box>
              </>
            ) : playing ? (
              <Typography
                variant="caption"
                sx={{ color: lamp.go, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
              >
                −{formatTime(remaining)}
              </Typography>
            ) : null}
          </Box>
          <Box
            className={actionsOpen ? "row-reveal is-open" : "row-reveal"}
            sx={{ display: "flex", gap: 0.25, pointerEvents: "auto" }}
          >
            <Tooltip title={sound.loop ? "Loop on" : "Loop off"}>
              <IconButton
                size="small"
                aria-label="Loop"
                aria-pressed={sound.loop}
                onClick={() => dispatch(editSound({ id: sound.id, loop: !sound.loop }))}
                sx={{ color: sound.loop ? lamp.go : undefined }}
              >
                <Repeat sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={`Volume ${Math.round(sound.volume * 100)}%`}>
              <IconButton
                size="small"
                aria-label="Volume"
                aria-haspopup="dialog"
                onClick={(event) => setVolumeAnchor(event.currentTarget)}
              >
                <VolumeIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <IconButton
              size="small"
              aria-label={`More for ${sound.title}`}
              aria-haspopup="menu"
              onClick={(event) => menu.openFrom(event.currentTarget)}
            >
              <MoreHoriz sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </Box>
      </Box>

      <Popover
        open={Boolean(volumeAnchor)}
        anchorEl={volumeAnchor}
        onClose={() => setVolumeAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        transformOrigin={{ vertical: "bottom", horizontal: "center" }}
        slotProps={{ paper: { sx: { mt: -0.75 } } }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1.5, width: 220, px: 2, py: 1 }}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <VolumeIcon fontSize="small" sx={{ color: ink.textMuted }} />
          <Slider
            size="small"
            aria-label={`Volume for ${sound.title}`}
            value={sound.volume}
            min={0}
            max={1}
            step={0.01}
            onChange={(_, value) =>
              dispatch(editSound({ id: sound.id, volume: value as number }))
            }
            sx={{ color: ink.text, "& .MuiSlider-rail": { bgcolor: lamp.off, opacity: 1 } }}
          />
          <Typography
            variant="caption"
            sx={{ width: 32, textAlign: "right", fontVariantNumeric: "tabular-nums" }}
          >
            {Math.round(sound.volume * 100)}%
          </Typography>
        </Box>
      </Popover>

      <Menu
        {...menu.menuProps}
        // Not a drag of the pad underneath
        onPointerDown={(event) => event.stopPropagation()}
      >
        <MenuItem
          onClick={() => {
            menu.close();
            toggle();
          }}
        >
          {playing ? "Stop" : "Play"}
        </MenuItem>
        <MenuItem
          onClick={() => {
            menu.close();
            onEdit(sound);
          }}
        >
          Edit…
        </MenuItem>
        <MenuItem
          onClick={() => {
            menu.close();
            navigator.clipboard.writeText(sound.id);
          }}
        >
          Copy ID
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            menu.close();
            onRemove(sound);
          }}
          sx={destructiveMenuItem}
        >
          Remove
        </MenuItem>
      </Menu>
    </Box>
  );
}
