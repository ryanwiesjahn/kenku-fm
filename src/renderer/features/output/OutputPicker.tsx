import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import Check from "@mui/icons-material/CheckRounded";
import ExpandMore from "@mui/icons-material/ExpandMoreRounded";
import Headphones from "@mui/icons-material/HeadphonesRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { keyframes } from "@mui/material/styles";

import { RootState } from "../../app/store";
import { bottomBarHeight, easeOut, ink, lamp, runningLight } from "../../app/tokens";
import { ConnectionStatus } from "../connection/connectionSlice";
import { addOutput, removeOutput, setGuilds, setOutput } from "./outputSlice";

const LOCAL = "local";

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

function Dot({ color, pulsing }: { color: string; pulsing?: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 8,
        height: 8,
        flexShrink: 0,
        borderRadius: "50%",
        bgcolor: color,
        ...(pulsing && {
          animation: `${pulse} 0.9s ease-in-out infinite`,
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }),
      }}
    />
  );
}

const CONNECTION: Record<ConnectionStatus, { color: string; label: string }> = {
  ready: { color: lamp.go, label: "Discord connected" },
  connecting: { color: lamp.start, label: "Connecting to Discord" },
  disconnected: { color: lamp.off, label: "Discord not connected" },
};

/** Join, leave and track Discord channels and the local output */
function useOutputs() {
  const dispatch = useDispatch();
  const output = useSelector((state: RootState) => state.output);
  const multiple = useSelector(
    (state: RootState) => state.settings.multipleOutputsEnabled,
  );

  useEffect(() => {
    window.kenku.on("DISCORD_GUILDS", (args) => {
      dispatch(setGuilds(args[0]));
    });
    window.kenku.on("DISCORD_CHANNEL_LEFT", (args) => {
      dispatch(removeOutput(args[0]));
    });
    window.kenku.on("DISCORD_CHANNEL_JOINED", (args) => {
      dispatch(addOutput(args[0]));
    });
    return () => {
      window.kenku.removeAllListeners("DISCORD_GUILDS");
      window.kenku.removeAllListeners("DISCORD_CHANNEL_LEFT");
      window.kenku.removeAllListeners("DISCORD_CHANNEL_JOINED");
    };
  }, [dispatch]);

  function guildOf(channelId: string) {
    return output.guilds.find((guild) =>
      guild.voiceChannels.some((channel) => channel.id === channelId),
    );
  }

  function select(channelId: string) {
    if (multiple) {
      if (output.outputs.includes(channelId)) {
        dispatch(removeOutput(channelId));
        if (channelId === LOCAL) window.kenku.setLoopback(false);
        else window.kenku.leaveChannel(channelId);
        return;
      }
      dispatch(addOutput(channelId));
      if (channelId === LOCAL) {
        window.kenku.setLoopback(true);
        return;
      }
      // Discord allows one channel per server, so leave this server's other one
      const guild = guildOf(channelId);
      const sameGuild = output.outputs.find(
        (id) => id !== LOCAL && guild && guildOf(id)?.id === guild.id,
      );
      if (sameGuild) {
        dispatch(removeOutput(sameGuild));
        window.kenku.leaveChannel(sameGuild);
      }
      window.kenku.joinChannel(channelId);
      return;
    }

    const previous = output.outputs[0];
    if (previous === channelId) return;
    if (previous) {
      if (previous === LOCAL) window.kenku.setLoopback(false);
      else window.kenku.leaveChannel(previous);
    }
    dispatch(setOutput(channelId));
    if (channelId === LOCAL) window.kenku.setLoopback(true);
    else window.kenku.joinChannel(channelId);
  }

  return { output, multiple, guildOf, select };
}

/**
 * Where the audio goes, docked at the foot of the sidebar: the Discord channel
 * the players hear, picked from a menu that opens upward inside the sidebar
 * (the player view covers everything to its right).
 */
export function OutputPicker({
  onOpenSettings,
}: {
  onOpenSettings: () => void;
}) {
  const status = useSelector((state: RootState) => state.connection.status);
  const { output, multiple, guildOf, select } = useOutputs();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const nameOf = (id: string) =>
    id === LOCAL
      ? "This computer"
      : (guildOf(id)?.voiceChannels.find((channel) => channel.id === id)
          ?.name ?? "Voice channel");

  const outputs = output.outputs;
  const title =
    outputs.length === 0
      ? "No output"
      : outputs.length === 1
        ? nameOf(outputs[0])
        : `${outputs.length} outputs`;
  const subtitle =
    outputs.length === 1 && outputs[0] !== LOCAL
      ? (guildOf(outputs[0])?.name ?? CONNECTION[status].label)
      : outputs.length > 1
        ? outputs.map(nameOf).join(", ")
        : CONNECTION[status].label;
  const connection = CONNECTION[status];
  // Green only when Discord is up and the players can hear it
  const live = status === "ready" && outputs.some((id) => id !== LOCAL);

  function item(id: string, name: string) {
    const selected = outputs.includes(id);
    return (
      <MenuItem
        key={id}
        role={multiple ? "menuitemcheckbox" : "menuitemradio"}
        aria-checked={selected}
        selected={selected}
        onClick={() => {
          select(id);
          if (!multiple) setOpen(false);
        }}
        sx={{ gap: 1.25, minHeight: 36, fontSize: "0.875rem" }}
      >
        <Dot color={selected ? lamp.go : lamp.off} />
        <Box
          component="span"
          sx={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {name}
        </Box>
        {multiple && selected && (
          <Check fontSize="small" sx={{ color: ink.textSecondary }} />
        )}
      </MenuItem>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        boxSizing: "border-box",
        height: bottomBarHeight,
        px: 1,
        borderTop: `1px solid ${ink.rule}`,
      }}
    >
      <ButtonBase
        ref={anchorRef}
        onClick={() => setOpen(true)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Output: ${title}. ${connection.label}`}
        sx={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr) auto auto",
          alignItems: "center",
          columnGap: 1.25,
          height: 56,
          pl: 1.25,
          pr: 1,
          border: `1px solid ${ink.ruleStrong}`,
          borderRadius: 1,
          textAlign: "left",
          transition: `background-color 150ms ${easeOut}`,
          bgcolor: open ? ink.raisedHigh : "transparent",
          "&:hover": { bgcolor: ink.raisedHigh },
          "&.Mui-focusVisible": {
            outline: `2px solid ${runningLight}`,
            outlineOffset: 2,
          },
        }}
      >
        <Headphones fontSize="small" sx={{ color: ink.textSecondary }} />
        <Box sx={{ minWidth: 0, lineHeight: 1.25 }}>
          <Box
            sx={{
              fontSize: "0.8125rem",
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </Box>
          <Box
            sx={{
              fontSize: "0.75rem",
              color: ink.textMuted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {subtitle}
          </Box>
        </Box>
        <Box title={connection.label} sx={{ display: "flex" }}>
          <Dot
            color={
              live ? lamp.go : status === "connecting" ? lamp.start : lamp.off
            }
            pulsing={status === "connecting"}
          />
        </Box>
        <ExpandMore
          fontSize="small"
          sx={{
            color: ink.textMuted,
            transform: open ? "rotate(180deg)" : "none",
            transition: `transform 200ms ${easeOut}`,
          }}
        />
      </ButtonBase>
      <Menu
        anchorEl={anchorRef.current}
        open={open}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        transformOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            sx: {
              mt: -1,
              width: anchorRef.current?.offsetWidth,
              maxHeight: "calc(100vh - 120px)",
            },
          },
        }}
      >
        {output.guilds.flatMap((guild) => [
          <ListSubheader
            key={`guild-${guild.id}`}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              lineHeight: "32px",
              bgcolor: "inherit",
              fontSize: "0.6875rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: ink.textMuted,
            }}
          >
            <Avatar src={guild.icon} alt="" sx={{ width: 18, height: 18 }} />
            <Box
              component="span"
              sx={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {guild.name}
            </Box>
          </ListSubheader>,
          ...guild.voiceChannels.map((channel) =>
            item(channel.id, channel.name),
          ),
        ])}
        {output.guilds.length > 0 && <Divider />}
        {item(LOCAL, "This computer")}
        <Divider />
        <MenuItem
          onClick={() => {
            setOpen(false);
            onOpenSettings();
          }}
          sx={{ fontSize: "0.875rem", color: ink.textSecondary, minHeight: 36 }}
        >
          {status === "disconnected" ? "Connect Discord…" : "Discord settings…"}
        </MenuItem>
      </Menu>
    </Box>
  );
}
