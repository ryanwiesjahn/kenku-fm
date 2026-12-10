import React from "react";

import Back from "@mui/icons-material/ChevronLeftRounded";
import Search from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputBase, { InputBaseProps } from "@mui/material/InputBase";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import {
  easeOut,
  fontFamily,
  ink,
  runningLight,
} from "../../renderer/app/tokens";
import { PLAYER_BAR_SPACE } from "../features/player/playerBarSpace";

// --- Shared row styles ----------------------------------------------------

/** Small-caps state label ("Live", "Loop") */
export const statusSx = {
  // Trimmed to the capitals, so centring the box centres the letters: all
  // caps have no descenders to fill the space a line box keeps below them
  display: "inline-block",
  textBox: "trim-both cap alphabetic",
  fontFamily: fontFamily.ui,
  fontSize: "0.6875rem",
  fontWeight: 700,
  lineHeight: 1,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
} as const;

/** Focus ring drawn inside a full-row target */
export const overlayFocus = {
  "&.Mui-focusVisible": {
    outline: `2px solid ${runningLight}`,
    outlineOffset: -2,
  },
} as const;

/** Reveal row actions on hover or focus, always on touch */
export const revealSx = {
  "& .row-reveal": { opacity: 0, transition: `opacity 150ms ${easeOut}` },
  "&:hover .row-reveal, &:focus-within .row-reveal, & .row-reveal.is-open": {
    opacity: 1,
  },
  "@media (hover: none)": { "& .row-reveal": { opacity: 1 } },
} as const;

/** Archivo heading for a top-level section (folder, board) */
export const placeNameSx = {
  fontFamily: fontFamily.display,
  fontWeight: 800,
  fontSize: "1.0625rem",
  lineHeight: 1.3,
} as const;

export const idleHover = "rgba(232, 236, 243, 0.04)";

export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

// --- Page -----------------------------------------------------------------

/** A scrolling page in the content area, clear of the player bar */
export function Page({
  children,
  ...rest
}: React.ComponentProps<typeof Box>) {
  return (
    <Box
      {...rest}
      sx={{
        position: "relative",
        px: { xs: 2.5, md: 4 },
        pb: PLAYER_BAR_SPACE,
        minHeight: "100vh",
        ...rest.sx,
      }}
    >
      {children}
    </Box>
  );
}

/**
 * The sticky header every page opens with: an optional back step, the page
 * title in Archivo and its controls, closed by a strong rule.
 */
export function PageHeader({
  title,
  detail,
  onBack,
  backLabel = "Back",
  hideTitleBelow,
  children,
}: {
  title: React.ReactNode;
  /** Quiet text after the title ("12 tracks") */
  detail?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  /** Hide the title under this window width to make room for controls */
  hideTitleBelow?: number;
  children?: React.ReactNode;
}) {
  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 2,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 1.5,
        minHeight: 80,
        pt: 2.5,
        pb: 2,
        bgcolor: ink.ground,
        borderBottom: `1px solid ${ink.ruleStrong}`,
      }}
    >
      {onBack && (
        <Tooltip title={backLabel}>
          <IconButton
            aria-label={backLabel}
            onClick={onBack}
            sx={{ ml: -1, mr: -0.5 }}
          >
            <Back />
          </IconButton>
        </Tooltip>
      )}
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          gap: 1.5,
          minWidth: 0,
          mr: 1,
          ...(hideTitleBelow && {
            [`@media (max-width: ${hideTitleBelow}px)`]: { display: "none" },
          }),
        }}
      >
        <Typography variant="h3" component="h1" noWrap>
          {title}
        </Typography>
        {detail && (
          <Typography
            variant="body2"
            noWrap
            sx={{
              color: ink.textMuted,
              flexShrink: 0,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {detail}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

/** Pushes what follows it to the header's right edge */
export function HeaderActions({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: "auto" }}>
      {children}
    </Box>
  );
}

export function Keycap({ children }: { children: React.ReactNode }) {
  return (
    <Box
      component="kbd"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 20,
        height: 20,
        px: 0.625,
        border: `1px solid ${ink.ruleStrong}`,
        borderBottomWidth: 2,
        borderRadius: "4px",
        fontFamily: "inherit",
        fontSize: "0.6875rem",
        fontWeight: 500,
        color: ink.textMuted,
      }}
    >
      {children}
    </Box>
  );
}

/** The search field from the Library header, with its ⌘K keycaps */
export function SearchField({
  shortcut = true,
  ...props
}: InputBaseProps & { shortcut?: boolean }) {
  return (
    <Box
      sx={{
        flex: "1 1 220px",
        maxWidth: 420,
        display: "flex",
        alignItems: "center",
        gap: 1,
        height: 38,
        pl: 1.5,
        pr: 1.25,
        bgcolor: ink.raised,
        border: `1px solid ${ink.ruleStrong}`,
        borderRadius: 1,
        color: ink.textMuted,
        transition: `border-color 150ms ${easeOut}`,
        "&:hover": { borderColor: ink.textMuted },
        "&:focus-within": { borderColor: runningLight },
      }}
    >
      <Search fontSize="small" />
      <InputBase {...props} sx={{ flex: 1, minWidth: 0, color: ink.text }} />
      {shortcut && (
        <>
          <Keycap>⌘</Keycap>
          <Keycap>K</Keycap>
        </>
      )}
    </Box>
  );
}

/**
 * What an empty page says: what goes here, and the first step. Sits on the
 * ground with no card around it.
 */
export function EmptyState({
  title,
  children,
  actions,
}: {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <Box sx={{ maxWidth: 520, py: 7 }}>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      <Typography sx={{ color: ink.textSecondary, mt: 1 }}>{children}</Typography>
      {actions && (
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 2.5 }}>
          {actions}
        </Box>
      )}
    </Box>
  );
}

/**
 * Covers the page while files are dragged over it and says what dropping
 * them will do.
 */
export function DropOverlay({
  open,
  label,
  detail,
}: {
  open: boolean;
  label: string;
  detail?: string;
}) {
  return (
    <Box
      aria-hidden={!open}
      sx={{
        position: "fixed",
        inset: 0,
        bottom: "var(--player-bar-height, 80px)",
        zIndex: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
        bgcolor: "rgba(14, 20, 32, 0.92)",
        opacity: open ? 1 : 0,
        visibility: open ? "visible" : "hidden",
        transition: `opacity 150ms ${easeOut}, visibility 150ms`,
        pointerEvents: "none",
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 560,
          py: 6,
          px: 4,
          textAlign: "center",
          border: `1px dashed ${ink.textMuted}`,
          borderRadius: 1,
        }}
      >
        <Typography variant="h6" component="p">
          {label}
        </Typography>
        {detail && (
          <Typography variant="body2" sx={{ color: ink.textSecondary, mt: 0.75 }}>
            {detail}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

/** Asks before something that can't be undone */
export function ConfirmDialog({
  open,
  title,
  children,
  confirm,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  /** The button's label, naming the action ("Delete soundboard") */
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 600, fontSize: "1.0625rem" }}>
        {title}
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ color: ink.textSecondary }}>{children}</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
