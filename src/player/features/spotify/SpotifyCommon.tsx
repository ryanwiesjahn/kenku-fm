import React, { useCallback, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Back from "@mui/icons-material/ChevronLeftRounded";
import ExpandMore from "@mui/icons-material/ExpandMoreRounded";
import FolderIcon from "@mui/icons-material/FolderRounded";
import MusicNote from "@mui/icons-material/MusicNoteRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import { keyframes } from "@mui/material/styles";
import { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { useHideScrollbar } from "../../../renderer/common/useHideScrollbar";

/** Room for the player bar fixed to the bottom of the window */
export const PLAYER_BAR_SPACE = "248px";

/**
 * Square artwork that fades in once loaded, with a placeholder for playlists
 * without a cover or when the image fails.
 */
export function Cover({
  src,
  alt = "",
  size,
  radius = 1.5,
  folder,
  sx,
}: {
  src?: string;
  alt?: string;
  /** Fixed size in px, fills the width when not set */
  size?: number;
  /** Theme spacing units, the theme's radius is 16px */
  radius?: number;
  /** Show a folder placeholder instead of a note */
  folder?: boolean;
  sx?: SxProps<Theme>;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const Placeholder = folder ? FolderIcon : MusicNote;

  return (
    <Box
      sx={[
        {
          position: "relative",
          width: size ?? "100%",
          height: size,
          aspectRatio: "1 / 1",
          flexShrink: 0,
          borderRadius: radius,
          overflow: "hidden",
          bgcolor: "rgba(255, 255, 255, 0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "rgba(255, 255, 255, 0.3)",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {(!src || failed) && (
        <Placeholder sx={{ fontSize: size ? size * 0.45 : "3rem" }} />
      )}
      {src && !failed && (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading="lazy"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: loaded ? 1 : 0,
            transition: "opacity 240ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />
      )}
    </Box>
  );
}

const bounce = keyframes`
  0%, 100% { transform: scaleY(0.3); }
  50% { transform: scaleY(1); }
`;

/** Equalizer bars marking what's playing, still while paused */
export function NowPlayingBars({
  playing,
  size = 14,
}: {
  playing: boolean;
  size?: number;
}) {
  return (
    <Box
      role="img"
      aria-label={playing ? "Playing" : "Paused"}
      sx={{
        display: "inline-flex",
        alignItems: "flex-end",
        gap: "2px",
        width: size,
        height: size,
        color: "primary.main",
      }}
    >
      {[0, 1, 2].map((bar) => (
        <Box
          key={bar}
          sx={{
            flex: 1,
            height: "100%",
            borderRadius: "1px",
            bgcolor: "currentColor",
            transformOrigin: "bottom",
            transform: `scaleY(${[0.5, 0.9, 0.65][bar]})`,
            animation: playing
              ? `${bounce} ${[0.9, 0.7, 1.1][bar]}s ease-in-out infinite`
              : "none",
            animationDelay: `${bar * -0.25}s`,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
      ))}
    </Box>
  );
}

/**
 * The layout shared by the Spotify pages, matching Kenku's own pages: a
 * header with a back button, then a scrolling body that fades at its edges.
 */
export function SpotifyPage({
  title,
  below,
  actions,
  onBack,
  children,
}: {
  title: React.ReactNode;
  /** Under the title, e.g. breadcrumbs */
  below?: React.ReactNode;
  actions?: React.ReactNode;
  /** Defaults to going back in history */
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hideScrollbar = useHideScrollbar(scrollRef);

  return (
    <Container
      sx={{
        p: "0px !important",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        overflow: "hidden",
      }}
    >
      <Stack direction="row" alignItems="center" gap={2} sx={{ p: 4, pb: 2 }}>
        <IconButton
          aria-label="Back"
          onClick={onBack ?? (() => navigate(-1))}
          sx={{ alignSelf: below ? "flex-start" : "center", mt: below ? 1 : 0 }}
        >
          <Back />
        </IconButton>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="h3" noWrap component="h1">
            {title}
          </Typography>
          {below}
        </Box>
        {actions && (
          <Stack direction="row" alignItems="center" gap={1} flexShrink={0}>
            {actions}
          </Stack>
        )}
      </Stack>
      <Box
        ref={scrollRef}
        {...hideScrollbar}
        sx={{
          flexGrow: 1,
          overflowY: "auto",
          px: 4,
          pt: 2,
          pb: PLAYER_BAR_SPACE,
          maskImage:
            "linear-gradient(to bottom, transparent, black 16px, black calc(100% - 16px), transparent)",
        }}
      >
        {children}
      </Box>
    </Container>
  );
}

/** A responsive grid of cards, as many columns as fit */
export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(168px, 1fr))",
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      variant="h5"
      component="h2"
      sx={{ mt: 5, mb: 2, "&:first-child": { mt: 0 } }}
    >
      {children}
    </Typography>
  );
}

/** State kept in localStorage, so it's the same next time the app opens */
export function useStoredState<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T = (value): value is T =>
    typeof value === typeof initial
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored === null) return initial;
      const parsed: unknown = JSON.parse(stored);
      return isValid(parsed) ? parsed : initial;
    } catch {
      return initial;
    }
  });
  const store = useCallback(
    (next: T) => {
      localStorage.setItem(key, JSON.stringify(next));
      setValue(next);
    },
    [key]
  );
  return [value, store];
}

/** A rotating chevron for things that expand */
export function ExpandIcon({
  open,
  fontSize = "medium",
}: {
  open: boolean;
  fontSize?: "small" | "medium";
}) {
  return (
    <ExpandMore
      fontSize={fontSize}
      sx={{
        color: "text.secondary",
        transform: open ? "none" : "rotate(-90deg)",
        transition: "transform 200ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    />
  );
}

/** A section heading that folds its content away when clicked */
export function CollapsibleSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: React.ReactNode;
  open: boolean;
  onToggle: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const contentId = useId();
  return (
    <Box sx={{ mt: 5, "&:first-of-type": { mt: 0 } }}>
      <Typography variant="h5" component="h2" sx={{ mb: open ? 2 : 0, transition: "margin 200ms" }}>
        <ButtonBase
          onClick={() => onToggle(!open)}
          aria-expanded={open}
          aria-controls={contentId}
          sx={{
            font: "inherit",
            gap: 0.5,
            borderRadius: 1,
            pr: 1,
            "&:hover .MuiSvgIcon-root, &:focus-visible .MuiSvgIcon-root": {
              color: "text.primary",
            },
          }}
        >
          {title}
          <ExpandIcon open={open} />
        </ButtonBase>
      </Typography>
      <Collapse in={open} id={contentId}>
        {children}
      </Collapse>
    </Box>
  );
}
