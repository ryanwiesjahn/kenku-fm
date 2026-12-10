import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import DragIndicator from "@mui/icons-material/DragIndicatorRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

import { easeOut, fontFamily, ink, lamp, runningLight } from "../../../renderer/app/tokens";
import { useCues, useCueState, useSourceInfo } from "./CueProvider";
import { toStandby } from "./cueingSlice";
import { Lamp, STATE_COLOR, STATE_LABEL } from "./Lamp";
import { CueSource, sourceKey } from "./sessionsSlice";

/** Number margin, lamp, title, source, status, actions */
export const CUE_COLUMNS = "84px 16px minmax(0, 1fr) minmax(120px, 180px) 84px 132px";

export type CueRowProps = {
  /** Unique in the list, and the drag id in a setlist */
  id: string;
  number: string;
  source: CueSource;
  note?: string;
  /** Setlist cues can be noted, moved and removed */
  editable?: boolean;
  onEditNote?: (note: string) => void;
  onRemove?: () => void;
  onMove?: (offset: -1 | 1) => void;
};

export function CueRow({
  id,
  number,
  source,
  note,
  editable,
  onEditNote,
  onRemove,
  onMove,
}: CueRowProps) {
  const navigate = useNavigate();
  const { fire, arm, togglePlaying } = useCues();
  const state = useCueState(source);
  const info = useSourceInfo(source);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [editing, setEditing] = useState(false);

  const sortable = useSortable({ id, disabled: !editable });
  const current = state === "live" || state === "paused";
  const tint =
    state === "standby"
      ? lamp.standbyWash
      : current || state === "incoming"
        ? lamp.goWash
        : "transparent";

  function handleGo() {
    if (state === "incoming") return;
    if (current) {
      togglePlaying(source);
    } else {
      fire(source);
    }
  }

  const goLabel = current
    ? `${state === "live" ? "Pause" : "Resume"} ${number} ${info.title}`
    : `GO ${number} ${info.title}`;

  return (
    <Box
      ref={sortable.setNodeRef}
      role="listitem"
      data-cue-id={id}
      data-cue-key={sourceKey(source)}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      sx={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: CUE_COLUMNS,
        alignItems: "center",
        columnGap: 1.5,
        minHeight: 60,
        pr: 1,
        bgcolor: tint,
        borderBottom: `1px solid ${ink.rule}`,
        opacity: sortable.isDragging ? 0.5 : 1,
        transition: `background-color 180ms ${easeOut}`,
        "&:hover": {
          bgcolor: tint === "transparent" ? "rgba(232, 236, 243, 0.04)" : tint,
        },
        "&:hover .cue-reveal, &:focus-within .cue-reveal": { opacity: 1 },
        "@media (hover: none)": { "& .cue-reveal": { opacity: 1 } },
      }}
    >
      {/* GO covers the row up to the actions, so the whole cue is the target */}
      <ButtonBase
        onClick={handleGo}
        aria-label={goLabel}
        aria-busy={state === "incoming"}
        sx={{
          position: "absolute",
          inset: 0,
          right: 132,
          "&.Mui-focusVisible": {
            outline: `2px solid ${runningLight}`,
            outlineOffset: -2,
          },
        }}
      />
      <Box
        sx={{
          alignSelf: "stretch",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 0.25,
          pr: 1.5,
          borderRight: `1px solid ${ink.ruleStrong}`,
          position: "relative",
          pointerEvents: "none",
        }}
      >
        {editable && (
          <Box
            className="cue-reveal"
            {...sortable.attributes}
            {...sortable.listeners}
            aria-label={`Drag to reorder ${number}`}
            sx={{
              pointerEvents: "auto",
              display: "flex",
              color: ink.textMuted,
              cursor: "grab",
              opacity: 0,
              transition: `opacity 150ms ${easeOut}`,
              "&:active": { cursor: "grabbing" },
            }}
          >
            <DragIndicator fontSize="small" />
          </Box>
        )}
        <Typography
          component="span"
          sx={{
            fontFamily: fontFamily.display,
            fontWeight: 800,
            fontSize: "1.25rem",
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
            color: STATE_COLOR[state] ?? (state === "played" ? ink.textMuted : ink.textSecondary),
          }}
        >
          {number}
        </Typography>
      </Box>
      <Box sx={{ pointerEvents: "none" }}>
        <Lamp state={state} />
      </Box>
      <Box sx={{ minWidth: 0, py: 1, position: "relative", pointerEvents: editing ? "auto" : "none" }}>
        <Typography
          noWrap
          sx={{
            fontWeight: 600,
            color: state === "played" || info.missing ? ink.textSecondary : ink.text,
          }}
        >
          {info.title}
        </Typography>
        {editing ? (
          <InputBase
            autoFocus
            fullWidth
            defaultValue={note ?? ""}
            placeholder="Add a note, e.g. when the wyrm wakes"
            inputProps={{ "aria-label": `Note for ${number}`, maxLength: 120 }}
            onBlur={(event) => {
              onEditNote?.(event.target.value);
              setEditing(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                (event.target as HTMLInputElement).blur();
              } else if (event.key === "Escape") {
                setEditing(false);
              }
            }}
            sx={{
              fontSize: "0.8125rem",
              color: ink.text,
              px: 0.75,
              mx: -0.75,
              borderRadius: 1,
              bgcolor: ink.raised,
              boxShadow: `inset 0 0 0 1px ${ink.ruleStrong}`,
            }}
          />
        ) : (
          note && (
            <Typography variant="body2" noWrap sx={{ color: ink.textSecondary }}>
              {note}
            </Typography>
          )
        )}
      </Box>
      <Typography variant="body2" noWrap sx={{ color: ink.textSecondary, pointerEvents: "none" }}>
        {info.detail}
      </Typography>
      <Typography
        variant="overline"
        noWrap
        sx={{
          lineHeight: 1,
          color: STATE_COLOR[state] ?? ink.textMuted,
          pointerEvents: "none",
        }}
      >
        {STATE_LABEL[state]}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 0.5 }}>
        {!current && state !== "incoming" && (
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            className="cue-reveal"
            aria-label={state === "standby" ? `Clear standby for ${number}` : undefined}
            onClick={() => arm(state === "standby" ? undefined : toStandby(number, info.title, source))}
            sx={{
              minWidth: 0,
              px: 1.25,
              py: 0.25,
              opacity: 0,
              transition: `opacity 150ms ${easeOut}`,
            }}
          >
            {state === "standby" ? "Clear" : "Standby"}
          </Button>
        )}
        <IconButton
          size="small"
          className="cue-reveal"
          aria-label={`More for ${number} ${info.title}`}
          aria-haspopup="menu"
          onClick={(event) => setMenu(event.currentTarget)}
          sx={{ opacity: menu ? 1 : 0, transition: `opacity 150ms ${easeOut}` }}
        >
          <MoreHoriz fontSize="small" />
        </IconButton>
      </Box>
      <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {info.link && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              navigate(info.link);
            }}
          >
            Open playlist
          </MenuItem>
        )}
        {editable && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              setEditing(true);
            }}
          >
            {note ? "Edit note" : "Add note"}
          </MenuItem>
        )}
        {editable && onMove && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              onMove(-1);
            }}
          >
            Move up
          </MenuItem>
        )}
        {editable && onMove && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              onMove(1);
            }}
          >
            Move down
          </MenuItem>
        )}
        {editable && onRemove && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              onRemove();
            }}
            sx={{ color: lamp.stop }}
          >
            Remove cue
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
}
