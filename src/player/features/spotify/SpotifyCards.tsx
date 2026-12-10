import React from "react";

import FolderIcon from "@mui/icons-material/FolderRounded";
import Pause from "@mui/icons-material/PauseRounded";
import PlayArrow from "@mui/icons-material/PlayArrowRounded";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import CardActionArea from "@mui/material/CardActionArea";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { incomingRingSx } from "../player/incoming";
import { Cover, NowPlayingBars } from "./SpotifyCommon";
import {
  playlistImage,
  playlistTrackCount,
  SpotifyPlaylist,
} from "./spotifyApi";
import { LibraryFolder } from "./SpotifyLibraryProvider";
import { useSpotifyPlaylist } from "./useSpotifyPlaylist";

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function CardShell({
  label,
  onOpen,
  cover,
  title,
  subtitle,
  action,
  highlighted,
  incoming,
  raised,
}: {
  label: string;
  onOpen: () => void;
  cover: React.ReactNode;
  title: React.ReactNode;
  subtitle: React.ReactNode;
  action?: React.ReactNode;
  highlighted?: boolean;
  /** Being switched to, so it pulses until it starts */
  incoming?: boolean;
  /** Lift the card off a paper surface it sits on */
  raised?: boolean;
}) {
  const base = raised ? "rgba(255, 255, 255, 0.05)" : "background.paper";
  return (
    <Card
      sx={{
        position: "relative",
        containerType: "inline-size",
        bgcolor: highlighted || incoming ? "rgba(187, 153, 255, 0.12)" : base,
        boxShadow: raised ? "none" : undefined,
        ...(incoming && incomingRingSx),
        transition: `background-color 200ms ${EASE_OUT}, transform 200ms ${EASE_OUT}`,
        "&:hover": {
          bgcolor: highlighted
            ? "rgba(187, 153, 255, 0.16)"
            : "rgba(255, 255, 255, 0.08)",
        },
        // Reveal the play button while the card is hovered or focused
        "&:hover .card-action, &:focus-within .card-action": {
          opacity: 1,
          transform: "translateY(0)",
        },
      }}
    >
      <CardActionArea
        aria-label={label}
        onClick={onOpen}
        sx={{ p: 1.5, "&:active": { transform: "scale(0.98)" } }}
      >
        {cover}
        <Typography
          variant="body1"
          noWrap
          sx={{ fontWeight: 600, mt: 1.5 }}
          title={typeof title === "string" ? title : undefined}
        >
          {title}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          noWrap
          component="div"
          sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
        >
          {subtitle}
        </Typography>
      </CardActionArea>
      {action}
    </Card>
  );
}

/** Floating play button over the bottom right of a card's cover */
function CoverAction({
  visible,
  children,
}: {
  visible: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box
      className="card-action"
      sx={{
        position: "absolute",
        // The cover is square and spans the card less its 12px padding, so
        // its bottom edge sits at 100cqw - 12px. Inset the 48px button by 8px.
        right: 20,
        top: "calc(100cqw - 12px - 48px - 8px)",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(8px)",
        transition: `opacity 200ms ${EASE_OUT}, transform 200ms ${EASE_OUT}`,
      }}
    >
      {children}
    </Box>
  );
}

export function SpotifyPlaylistCard({
  playlist,
  onOpen,
  raised,
}: {
  playlist: SpotifyPlaylist;
  onOpen: () => void;
  raised?: boolean;
}) {
  const { isCurrent, playing, incoming, ready, playPause } =
    useSpotifyPlaylist(playlist);
  const count = playlistTrackCount(playlist);
  const owner = playlist.owner.display_name;

  return (
    <CardShell
      label={`Open ${playlist.name}`}
      onOpen={onOpen}
      highlighted={isCurrent}
      incoming={Boolean(incoming)}
      raised={raised}
      cover={<Cover src={playlistImage(playlist)} />}
      title={playlist.name}
      subtitle={
        <>
          {incoming ? (
            <CircularProgress size={12} thickness={6} sx={{ flexShrink: 0 }} />
          ) : (
            isCurrent && <NowPlayingBars playing={playing} size={12} />
          )}
          <Box
            component="span"
            sx={{
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              color: incoming ? "primary.main" : undefined,
            }}
          >
            {incoming
              ? "Starting…"
              : count !== undefined
                ? plural(count, "song")
                : owner ?? "Playlist"}
          </Box>
        </>
      }
      action={
        <CoverAction visible={isCurrent || Boolean(incoming)}>
          <Tooltip title={ready ? "" : "Connecting to Spotify…"}>
            <span>
              <IconButton
                aria-label={
                  incoming
                    ? `Starting ${playlist.name}`
                    : playing
                      ? `Pause ${playlist.name}`
                      : `Play ${playlist.name}`
                }
                aria-busy={Boolean(incoming)}
                disabled={!ready}
                // Already on its way, so another press would only restart it
                onClick={incoming ? undefined : playPause}
                sx={{
                  width: 48,
                  height: 48,
                  bgcolor: "primary.main",
                  color: "#1e2231",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
                  "&:hover": { bgcolor: "#cbb2ff", transform: "scale(1.04)" },
                  "&.Mui-disabled": {
                    bgcolor: "rgba(187, 153, 255, 0.4)",
                    color: "#1e2231",
                  },
                  transition: `transform 150ms ${EASE_OUT}, background-color 150ms`,
                }}
              >
                {incoming ? (
                  <CircularProgress size={22} thickness={5} color="inherit" />
                ) : playing ? (
                  <Pause fontSize="large" />
                ) : (
                  <PlayArrow fontSize="large" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </CoverAction>
      }
    />
  );
}

/** Up to four covers of the playlists inside, as a 2x2 mosaic */
function folderCovers(folder: LibraryFolder, limit = 4): string[] {
  const covers: string[] = [];
  const visit = (nodes: LibraryFolder["children"]) => {
    for (const node of nodes) {
      if (covers.length >= limit) return;
      if (node.type === "folder") {
        visit(node.children);
      } else {
        const image = playlistImage(node.playlist, true);
        if (image) covers.push(image);
      }
    }
  };
  visit(folder.children);
  return covers;
}

function FolderCover({ folder }: { folder: LibraryFolder }) {
  const covers = folderCovers(folder);
  return (
    <Box sx={{ position: "relative" }}>
      {covers.length < 4 ? (
        <Cover src={covers[0]} folder />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            borderRadius: 1.5,
            overflow: "hidden",
            aspectRatio: "1 / 1",
          }}
        >
          {covers.map((src, index) => (
            <Cover key={index} src={src} radius={0} />
          ))}
        </Box>
      )}
      <Box
        sx={{
          position: "absolute",
          left: 8,
          top: 8,
          width: 32,
          height: 32,
          borderRadius: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "rgba(30, 34, 49, 0.85)",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.35)",
        }}
      >
        <FolderIcon sx={{ fontSize: 20, color: "primary.main" }} />
      </Box>
    </Box>
  );
}

export function SpotifyFolderCard({
  folder,
  onOpen,
}: {
  folder: LibraryFolder;
  onOpen: () => void;
}) {
  const folderCount = folder.children.filter(
    (child) => child.type === "folder"
  ).length;
  const parts = [plural(folder.playlistCount, "playlist")];
  if (folderCount > 0) {
    parts.push(plural(folderCount, "folder"));
  }
  return (
    <CardShell
      label={`Open folder ${folder.name}`}
      onOpen={onOpen}
      cover={<FolderCover folder={folder} />}
      title={folder.name}
      subtitle={parts.join(" · ")}
    />
  );
}

export function CardSkeleton() {
  return (
    <Card sx={{ p: 1.5 }} aria-hidden>
      <Skeleton variant="rounded" sx={{ width: "100%", height: "auto", aspectRatio: "1 / 1", borderRadius: 1.5 }} />
      <Skeleton variant="text" sx={{ mt: 1.5, width: "80%", fontSize: "1rem" }} />
      <Skeleton variant="text" sx={{ width: "50%", fontSize: "0.875rem" }} />
    </Card>
  );
}
