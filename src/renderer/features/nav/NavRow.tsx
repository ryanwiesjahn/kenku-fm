import React from "react";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { easeOut, ink, runningLight } from "../../app/tokens";

type NavRowProps = {
  icon?: React.ReactNode;
  label: string;
  selected?: boolean;
  onClick: () => void;
  onDoubleClick?: () => void;
  /** Buttons at the end of the row, shown on hover and when selected */
  actions?: React.ReactNode;
  /** Always shown at the end, such as a playing indicator */
  status?: React.ReactNode;
};

/** One line of the sidebar: a page of the player, an open web page, a bookmark */
export function NavRow({
  icon,
  label,
  selected,
  onClick,
  onDoubleClick,
  actions,
  status,
}: NavRowProps) {
  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        mx: 1,
        borderRadius: 1,
        bgcolor: selected ? ink.raisedHigh : "transparent",
        transition: `background-color 150ms ${easeOut}`,
        "&:hover": { bgcolor: selected ? ink.raisedHigh : ink.raised },
        "& .nav-actions": {
          opacity: selected ? 1 : 0,
          transition: `opacity 150ms ${easeOut}`,
        },
        "&:hover .nav-actions, &:focus-within .nav-actions": { opacity: 1 },
      }}
    >
      <ButtonBase
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        aria-current={selected ? "page" : undefined}
        sx={{
          flex: 1,
          minWidth: 0,
          justifyContent: "flex-start",
          gap: 1.25,
          height: 36,
          pl: 1.25,
          pr: 0.5,
          borderRadius: 1,
          textAlign: "left",
          color: selected ? ink.text : ink.textSecondary,
          "&:hover": { color: ink.text },
          "&.Mui-focusVisible": {
            outline: `2px solid ${runningLight}`,
            outlineOffset: -2,
          },
        }}
      >
        {icon && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 20,
              height: 20,
              flexShrink: 0,
              "& img": {
                width: 16,
                height: 16,
                objectFit: "contain",
                borderRadius: "3px",
              },
              "& .MuiSvgIcon-root": { fontSize: 20 },
            }}
          >
            {icon}
          </Box>
        )}
        <Box
          component="span"
          sx={{
            flex: 1,
            minWidth: 0,
            fontSize: "0.875rem",
            fontWeight: selected ? 600 : 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {label}
        </Box>
      </ButtonBase>
      {status}
      {actions && (
        <Box
          className="nav-actions"
          sx={{ display: "flex", alignItems: "center", pr: 0.5 }}
        >
          {actions}
        </Box>
      )}
    </Box>
  );
}

/** Small caps label over a group of rows */
export function NavHeading({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 32,
        mt: 2,
        mb: 0.25,
        pl: 2.25,
        pr: 1.25,
      }}
    >
      <Box
        component="h2"
        sx={{
          m: 0,
          fontSize: "0.6875rem",
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: ink.textMuted,
        }}
      >
        {children}
      </Box>
      {action}
    </Box>
  );
}

/**
 * The player and web views paint over this window, so a menu opened from the
 * sidebar must stay inside its column: it opens leftward from the button and
 * can't be wider than the sidebar.
 */
export const sidebarMenuProps = {
  anchorOrigin: { vertical: "bottom", horizontal: "right" },
  transformOrigin: { vertical: "top", horizontal: "right" },
  slotProps: { paper: { sx: { maxWidth: 216 } } },
} as const;
