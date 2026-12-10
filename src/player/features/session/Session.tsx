import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { v4 as uuid } from "uuid";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import ListSubheader from "@mui/material/ListSubheader";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import useMediaQuery from "@mui/material/useMediaQuery";
import Typography from "@mui/material/Typography";

import { ink } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { Sound } from "../soundboards/soundboardsSlice";
import { useSpotify } from "../spotify/SpotifyProvider";
import { useSpotifyLibrary } from "../spotify/SpotifyLibraryProvider";
import { AddCue, useCueOptions } from "./AddCue";
import { CUE_COLUMNS, CueRow } from "./CueRow";
import { sourceTitle } from "./CueProvider";
import { setOrder, toStandby } from "./cueingSlice";
import { EffectsRail } from "./EffectsRail";
import {
  addSetlist,
  editCueNote,
  LIBRARY_SETLIST,
  moveCue,
  removeCue,
  removeSetlist,
  renameSetlist,
  selectSetlist,
} from "./sessionsSlice";

type SessionProps = {
  onPlaySound: (sound: Sound) => void;
  onStopSound: (id: string) => void;
};

/** The cue list: the GM's running order for the night, called with GO */
export function Session({ onPlaySound, onStopSound }: SessionProps) {
  const dispatch = useDispatch();
  const sessions = useSelector((state: RootState) => state.sessions);
  const activeId =
    sessions.activeSetlistId !== LIBRARY_SETLIST &&
    sessions.setlists.byId[sessions.activeSetlistId]
      ? sessions.activeSetlistId
      : LIBRARY_SETLIST;
  const setlist = activeId === LIBRARY_SETLIST ? undefined : sessions.setlists.byId[activeId];
  const [editing, setEditing] = useState<"new" | "rename">();
  const [draft, setDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const narrow = useMediaQuery("(max-width: 1100px)");
  const [effectsOpen, setEffectsOpen] = useState(false);

  function startEditing(mode: "new" | "rename") {
    setDraft(mode === "rename" ? setlist?.title ?? "" : "");
    setEditing(mode);
  }

  function commitTitle() {
    const title = draft.trim();
    if (!title) return;
    if (editing === "new") {
      dispatch(addSetlist({ id: uuid(), title, cues: [] }));
    } else if (editing === "rename" && setlist) {
      dispatch(renameSetlist({ id: setlist.id, title }));
    }
    setEditing(undefined);
  }

  return (
    <Box
      sx={{
        height: "100vh",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) 360px",
        "@media (max-width: 1100px)": { gridTemplateColumns: "minmax(0, 1fr)" },
      }}
    >
      <Box component="main" sx={{ minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <Box
          component="header"
          sx={{
            display: "flex",
            alignItems: "flex-end",
            gap: 2,
            px: 4,
            pt: 3.5,
            pb: 2,
            borderBottom: `1px solid ${ink.ruleStrong}`,
          }}
        >
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h3" component="h1" noWrap>
              {setlist ? setlist.title : "Every playlist"}
            </Typography>
            <Typography variant="body2" sx={{ color: ink.textSecondary, mt: 0.5 }}>
              <CueCount setlistId={setlist?.id} /> · Click a cue to play it, or arm one with ↑ ↓ and press Space
            </Typography>
          </Box>
          {editing ? (
            <TextField
              autoFocus
              size="small"
              value={draft}
              placeholder="Dragonfall · Session 14"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitTitle();
                } else if (event.key === "Escape") {
                  setEditing(undefined);
                }
              }}
              onBlur={() => {
                if (!draft.trim()) setEditing(undefined);
              }}
              inputProps={{
                maxLength: 60,
                "aria-label": editing === "new" ? "New setlist name" : "Setlist name",
              }}
              sx={{ width: 280 }}
            />
          ) : (
            <>
              {narrow && (
                <Button size="small" variant="outlined" onClick={() => setEffectsOpen(true)}>
                  Effects
                </Button>
              )}
              <Select
                size="small"
                value={activeId}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "__new") startEditing("new");
                  else dispatch(selectSetlist(value));
                }}
                inputProps={{ "aria-label": "Setlist" }}
                // The title already names the list, so the picker names its job
                renderValue={() => "Setlists"}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value={LIBRARY_SETLIST}>Every playlist</MenuItem>
                {sessions.setlists.allIds.length > 0 && <ListSubheader>Setlists</ListSubheader>}
                {sessions.setlists.allIds.map((id) => (
                  <MenuItem key={id} value={id}>
                    {sessions.setlists.byId[id].title}
                  </MenuItem>
                ))}
                <MenuItem value="__new" sx={{ color: ink.textSecondary }}>
                  New setlist…
                </MenuItem>
              </Select>
              {setlist && (
                <>
                  <Button size="small" variant="outlined" onClick={() => startEditing("rename")}>
                    Rename
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => setConfirmDelete(true)}>
                    Delete
                  </Button>
                </>
              )}
            </>
          )}
        </Box>
        <Box
          sx={{
            flexGrow: 1,
            minHeight: 0,
            overflowY: "auto",
            pb: "calc(var(--player-bar-height, 112px) + 24px)",
          }}
        >
          {setlist ? <SetlistCues setlistId={setlist.id} /> : <LibraryCues onNewSetlist={() => startEditing("new")} />}
        </Box>
      </Box>
      {narrow ? (
        <Drawer
          anchor="right"
          open={effectsOpen}
          onClose={() => setEffectsOpen(false)}
          PaperProps={{
            sx: {
              width: 360,
              maxWidth: "100vw",
              bgcolor: ink.panel,
              backgroundImage: "none",
              // Stops above the GO bar so GO stays reachable
              height: "auto",
              bottom: "var(--player-bar-height, 112px)",
            },
          }}
        >
          <Box sx={{ minHeight: 0, flexGrow: 1, display: "flex", flexDirection: "column" }}>
            <EffectsRail onPlaySound={onPlaySound} onStopSound={onStopSound} inDrawer />
          </Box>
        </Drawer>
      ) : (
        <Box sx={{ minHeight: 0, display: "flex" }}>
          <EffectsRail onPlaySound={onPlaySound} onStopSound={onStopSound} />
        </Box>
      )}
      <DeleteDialog
        open={confirmDelete}
        title={setlist?.title}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (setlist) dispatch(removeSetlist(setlist.id));
          setConfirmDelete(false);
        }}
      />
    </Box>
  );
}

function CueCount({ setlistId }: { setlistId?: string }) {
  const options = useCueOptions();
  const count = useSelector((state: RootState) =>
    setlistId ? state.sessions.setlists.byId[setlistId]?.cues.length ?? 0 : options.length
  );
  return <>{count === 1 ? "1 cue" : `${count} cues`}</>;
}

/** The automatic list: every Kenku and visible Spotify playlist, numbered */
function LibraryCues({ onNewSetlist }: { onNewSetlist: () => void }) {
  const navigate = useNavigate();
  const options = useCueOptions();
  const library = useSpotifyLibrary();
  const { loggedIn } = useSpotify();
  const loadingSpotify = loggedIn && library.status === "loading";
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(
      setOrder(options.map((option, index) => toStandby(`Q${index + 1}`, option.title, option.source)))
    );
    return () => {
      dispatch(setOrder([]));
    };
  }, [dispatch, options]);

  return (
    <Box role="list" aria-label="Cues" aria-busy={loadingSpotify}>
      {options.map((option, index) => (
        <CueRow key={option.key} id={option.key} number={`Q${index + 1}`} source={option.source} />
      ))}
      {loadingSpotify && <SkeletonRows count={6} />}
      {loggedIn && library.status === "error" && (
        <Notice
          text="Your Spotify playlists didn't load."
          action="Try again"
          onAction={library.refresh}
        />
      )}
      {!loggedIn && (
        <Notice
          text={
            options.length === 0
              ? "No playlists yet. Sign in to Spotify to cue your playlists, or make a Kenku playlist from your own files."
              : "Sign in to Spotify to cue your Spotify playlists here too."
          }
          action="Open Spotify"
          onAction={() => navigate("/spotify")}
        />
      )}
      {options.length > 0 && (
        <Notice
          text="Prepping a session? A setlist keeps just tonight's cues, in running order, with notes."
          action="New setlist"
          onAction={onNewSetlist}
        />
      )}
    </Box>
  );
}

function SetlistCues({ setlistId }: { setlistId: string }) {
  const dispatch = useDispatch();
  const setlist = useSelector((state: RootState) => state.sessions.setlists.byId[setlistId]);
  const cues = useSelector((state: RootState) => state.sessions.cues);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const ids = useMemo(() => setlist?.cues.filter((id) => cues[id]) ?? [], [setlist, cues]);
  const library = useSpotifyLibrary();
  const playlists = useSelector((state: RootState) => state.playlists.playlists.byId);

  useEffect(() => {
    dispatch(
      setOrder(
        ids.map((id, index) =>
          toStandby(
            `Q${index + 1}`,
            sourceTitle(cues[id].source, playlists, library.playlistsById),
            cues[id].source
          )
        )
      )
    );
    return () => {
      dispatch(setOrder([]));
    };
  }, [dispatch, ids, cues, playlists, library.playlistsById]);

  if (!setlist) return null;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    dispatch(
      moveCue({
        setlistId,
        from: setlist.cues.indexOf(String(active.id)),
        to: setlist.cues.indexOf(String(over.id)),
      })
    );
  }

  return (
    <Box role="list" aria-label="Cues">
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id, index) => (
            <CueRow
              key={id}
              id={id}
              number={`Q${index + 1}`}
              source={cues[id].source}
              note={cues[id].note}
              editable
              onEditNote={(note) => dispatch(editCueNote({ cueId: id, note }))}
              onRemove={() => dispatch(removeCue({ setlistId, cueId: id }))}
              onMove={(offset) => {
                const from = setlist.cues.indexOf(id);
                const to = from + offset;
                if (to >= 0 && to < setlist.cues.length) {
                  dispatch(moveCue({ setlistId, from, to }));
                }
              }}
            />
          ))}
        </SortableContext>
      </DndContext>
      {ids.length === 0 && (
        <Typography sx={{ color: ink.textSecondary, px: 4, pt: 3, maxWidth: 560 }}>
          An empty setlist. Add tonight's music in the order you expect to need it: the tavern,
          the road, the fight. You can still click any cue out of order.
        </Typography>
      )}
      <Box sx={{ px: 4, py: 2, maxWidth: 640 }}>
        <AddCue setlistId={setlistId} nextNumber={`Q${ids.length + 1}`} />
      </Box>
    </Box>
  );
}

function SkeletonRows({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Box
          key={index}
          aria-hidden
          sx={{
            display: "grid",
            gridTemplateColumns: CUE_COLUMNS,
            alignItems: "center",
            columnGap: 1.5,
            minHeight: 60,
            borderBottom: `1px solid ${ink.rule}`,
          }}
        >
          <Box sx={{ alignSelf: "stretch", borderRight: `1px solid ${ink.ruleStrong}` }} />
          <Skeleton variant="circular" width={12} height={12} />
          <Skeleton width="40%" />
          <Skeleton width="60%" />
        </Box>
      ))}
    </>
  );
}

function Notice({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, px: 4, py: 2.5, borderBottom: `1px solid ${ink.rule}` }}>
      <Typography variant="body2" sx={{ color: ink.textSecondary, flexGrow: 1, maxWidth: 560 }}>
        {text}
      </Typography>
      <Button size="small" variant="outlined" onClick={onAction}>
        {action}
      </Button>
    </Box>
  );
}

function DeleteDialog({
  open,
  title,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{`Delete “${title}”?`}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ color: ink.textSecondary }}>
          The setlist and its notes go. Your playlists stay in the library.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" color="error" onClick={onConfirm}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
