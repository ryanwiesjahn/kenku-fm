import React from "react";
import { useNavigate } from "react-router-dom";

import ArrowOutward from "@mui/icons-material/ArrowOutwardRounded";
import ChevronRight from "@mui/icons-material/ChevronRightRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import {
  easeOut,
  fontFamily,
  ink,
  runningLight,
} from "../../../renderer/app/tokens";
import { HiddenItem } from "../spotify/SpotifyLibraryProvider";
import { HomeFolder, HomeNode, HomePlaylist } from "./libraryTree";
import {
  folderState,
  Lamp,
  STATE_COLOR,
  STATE_LABEL,
  STATE_WASH,
  STATE_WASH_HIGH,
} from "./Lamp";
import { PlayState } from "./PlayProvider";
import { PlaylistTile } from "./PlaylistTile";
import { MenuController, useMenu } from "../../common/useMenu";
import { overlayFocus, revealSx, statusSx } from "../../common/page";

export type ViewProps = {
  nodes: HomeNode[];
  isOpen: (folderId: string) => boolean;
  onToggle: (folderId: string) => void;
  stateOf: (key: string) => PlayState;
  onPlay: (playlist: HomePlaylist) => void;
  onHide: (item: HiddenItem) => void;
};

const INDENT = 22;
/** Width of the hover actions, which the row's play target stops short of */
const ACTIONS_WIDTH = 76;




function washSx(state: PlayState) {
  const wash = STATE_WASH[state];
  return {
    bgcolor: wash ?? "transparent",
    "&:hover": {
      bgcolor: STATE_WASH_HIGH[state] ?? "rgba(232, 236, 243, 0.04)",
    },
  };
}

function Status({ state }: { state: PlayState }) {
  if (state === "idle") return null;
  return (
    <Box component="span" sx={{ ...statusSx, color: STATE_COLOR[state] }}>
      {STATE_LABEL[state]}
    </Box>
  );
}

/** The ⋯ button and, for playlists, the open-page arrow */
function NodeActions({
  title,
  link,
  folder,
  menu,
  showOpen = true,
}: {
  title: string;
  link?: string;
  folder?: boolean;
  menu: MenuController;
  showOpen?: boolean;
}) {
  const navigate = useNavigate();
  const openLabel = folder ? "Open folder" : "Open playlist";
  return (
    <Box
      className={menu.open ? "row-reveal is-open" : "row-reveal"}
      sx={{ display: "flex", justifyContent: "flex-end", gap: 0.25 }}
    >
      {showOpen && link && (
        <Tooltip title={openLabel}>
          <IconButton
            size="small"
            aria-label={`${openLabel} ${title}`}
            onClick={() => navigate(link)}
          >
            <ArrowOutward fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      <IconButton
        size="small"
        aria-label={`More for ${title}`}
        aria-haspopup="menu"
        onClick={(event) => menu.openFrom(event.currentTarget)}
      >
        <MoreHoriz fontSize="small" />
      </IconButton>
    </Box>
  );
}

/** Everything a playlist row offers, from ⋯ or a right-click */
export function PlaylistMenu({
  playlist,
  state,
  menu,
  onPlay,
  onHide,
}: {
  playlist: HomePlaylist;
  state: PlayState;
  menu: MenuController;
  onPlay: (playlist: HomePlaylist) => void;
  onHide?: (item: HiddenItem) => void;
}) {
  const navigate = useNavigate();
  const act = (action: () => void) => () => {
    menu.close();
    action();
  };
  return (
    <Menu {...menu.menuProps}>
      <MenuItem
        disabled={state === "incoming"}
        onClick={act(() => onPlay(playlist))}
      >
        {state === "incoming"
          ? "Starting…"
          : state === "live"
            ? "Pause"
            : state === "paused"
              ? "Resume"
              : "Play"}
      </MenuItem>
      <MenuItem onClick={act(() => navigate(playlist.link))}>
        Open playlist
      </MenuItem>
      {playlist.hideable && onHide && (
        <MenuItem onClick={act(() => onHide(playlist.hideable))}>
          Hide from library
        </MenuItem>
      )}
    </Menu>
  );
}

function FolderMenu({
  folder,
  open,
  menu,
  onToggle,
  onHide,
}: {
  folder: HomeFolder;
  open: boolean;
  menu: MenuController;
  onToggle: (folderId: string) => void;
  onHide: (item: HiddenItem) => void;
}) {
  const navigate = useNavigate();
  const act = (action: () => void) => () => {
    menu.close();
    action();
  };
  return (
    <Menu {...menu.menuProps}>
      <MenuItem onClick={act(() => onToggle(folder.id))}>
        {open ? "Collapse" : "Expand"}
      </MenuItem>
      {folder.link && (
        <MenuItem onClick={act(() => navigate(folder.link))}>
          Open folder
        </MenuItem>
      )}
      {folder.hideable && (
        <MenuItem onClick={act(() => onHide(folder.hideable))}>
          Hide from library
        </MenuItem>
      )}
    </Menu>
  );
}

function Chevron({
  open,
  size = "medium",
}: {
  open: boolean;
  size?: "small" | "medium";
}) {
  return (
    <ChevronRight
      fontSize={size}
      sx={{
        color: ink.textMuted,
        transform: open ? "rotate(90deg)" : "none",
        transition: `transform 200ms ${easeOut}`,
      }}
    />
  );
}

// --- List ---------------------------------------------------------------

const LIST_COLUMNS = `18px 14px minmax(0, 1fr) auto 84px ${ACTIONS_WIDTH}px`;

function ListPlaylist({
  playlist,
  level,
  ...props
}: ViewProps & { playlist: HomePlaylist; level: number }) {
  const state = props.stateOf(playlist.key);
  const menu = useMenu();
  return (
    <Box
      role="listitem"
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          position: "relative",
          display: "grid",
          gridTemplateColumns: LIST_COLUMNS,
          alignItems: "center",
          columnGap: 1.25,
          minHeight: 40,
          pl: `${8 + level * INDENT}px`,
          pr: 1,
          borderRadius: 1,
          transition: `background-color 150ms ${easeOut}`,
          "@media (max-width: 1100px)": {
            gridTemplateColumns: `18px 14px minmax(0, 1fr) 84px ${ACTIONS_WIDTH}px`,
            "& .row-detail": { display: "none" },
          },
        },
        washSx(state),
        revealSx,
      ]}
    >
      <ButtonBase
        onClick={() => props.onPlay(playlist)}
        aria-label={
          state === "live"
            ? `Pause ${playlist.title}`
            : state === "paused"
              ? `Resume ${playlist.title}`
              : `Play ${playlist.title}`
        }
        aria-busy={state === "incoming"}
        sx={{
          position: "absolute",
          inset: 0,
          right: ACTIONS_WIDTH,
          borderRadius: 1,
          ...overlayFocus,
        }}
      />
      <span />
      <Lamp state={state} />
      <Typography noWrap sx={{ fontWeight: 500, pointerEvents: "none" }}>
        {playlist.title}
      </Typography>
      <Typography
        className="row-detail"
        variant="body2"
        noWrap
        sx={{
          color: ink.textMuted,
          fontVariantNumeric: "tabular-nums",
          pointerEvents: "none",
        }}
      >
        {playlist.detail}
      </Typography>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          pointerEvents: "none",
        }}
      >
        <Status state={state} />
      </Box>
      <NodeActions title={playlist.title} link={playlist.link} menu={menu} />
      <PlaylistMenu
        playlist={playlist}
        state={state}
        menu={menu}
        onPlay={props.onPlay}
        onHide={props.onHide}
      />
    </Box>
  );
}

function ListFolder({
  folder,
  level,
  ...props
}: ViewProps & { folder: HomeFolder; level: number }) {
  const open = props.isOpen(folder.id);
  const inner = folderState(folder.keys, props.stateOf);
  const shown = open ? "idle" : inner;
  const top = level === 0;
  const menu = useMenu();
  return (
    <Box
      component="section"
      aria-label={folder.name}
      sx={top ? { py: 0.5, borderBottom: `1px solid ${ink.rule}` } : undefined}
    >
      <Box
        onContextMenu={menu.onContextMenu}
        sx={[
          {
            position: "relative",
            display: "grid",
            gridTemplateColumns: LIST_COLUMNS,
            alignItems: "center",
            columnGap: 1.25,
            minHeight: top ? 44 : 40,
            pl: `${8 + level * INDENT}px`,
            pr: 1,
            borderRadius: 1,
            transition: `background-color 150ms ${easeOut}`,
            "&:hover": { bgcolor: "rgba(232, 236, 243, 0.04)" },
            "@media (max-width: 1100px)": {
              gridTemplateColumns: `18px 14px minmax(0, 1fr) 84px ${ACTIONS_WIDTH}px`,
              "& .row-detail": { display: "none" },
            },
          },
          revealSx,
        ]}
      >
        <ButtonBase
          onClick={() => props.onToggle(folder.id)}
          aria-expanded={open}
          aria-label={`${folder.name}, ${folder.keys.length} playlists`}
          sx={{
            position: "absolute",
            inset: 0,
            right: ACTIONS_WIDTH,
            borderRadius: 1,
            ...overlayFocus,
          }}
        />
        <Box sx={{ display: "flex", pointerEvents: "none" }}>
          <Chevron open={open} size="small" />
        </Box>
        <Lamp state={shown} hidden={shown === "idle"} />
        <Typography
          noWrap
          sx={{
            pointerEvents: "none",
            ...(top
              ? {
                  fontFamily: fontFamily.display,
                  fontWeight: 800,
                  fontSize: "1.0625rem",
                  lineHeight: 1.3,
                }
              : { fontWeight: 600 }),
          }}
        >
          {folder.name}
        </Typography>
        <Typography
          className="row-detail"
          variant="body2"
          noWrap
          sx={{ color: ink.textMuted, pointerEvents: "none" }}
        >
          {folder.keys.length}{" "}
          {folder.keys.length === 1 ? "playlist" : "playlists"}
        </Typography>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            pointerEvents: "none",
          }}
        >
          <Status state={shown} />
        </Box>
        <NodeActions
          title={folder.name}
          link={folder.link}
          folder
          showOpen={false}
          menu={menu}
        />
        <FolderMenu
          folder={folder}
          open={open}
          menu={menu}
          onToggle={props.onToggle}
          onHide={props.onHide}
        />
      </Box>
      {open && (
        <Box
          role="list"
          sx={{
            position: "relative",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              bottom: 8,
              left: 16 + level * INDENT,
              width: "1px",
              bgcolor: ink.ruleStrong,
            },
          }}
        >
          <ListNodes {...props} nodes={folder.children} level={level + 1} />
        </Box>
      )}
    </Box>
  );
}

function ListNodes({ nodes, level, ...props }: ViewProps & { level: number }) {
  return (
    <>
      {nodes.map((node) =>
        node.type === "folder" ? (
          <ListFolder
            key={`folder-${node.id}`}
            {...props}
            nodes={nodes}
            folder={node}
            level={level}
          />
        ) : (
          <ListPlaylist
            key={node.key}
            {...props}
            nodes={nodes}
            playlist={node}
            level={level}
          />
        ),
      )}
    </>
  );
}

/** The library as an outline: folders that fold, playlists as rows */
export function ListView(props: ViewProps) {
  return (
    <Box role="list" aria-label="Library" sx={{ pt: 1 }}>
      <ListNodes {...props} level={0} />
    </Box>
  );
}

// --- Grid ---------------------------------------------------------------

function PlaylistCard({
  playlist,
  ...props
}: ViewProps & { playlist: HomePlaylist }) {
  const state = props.stateOf(playlist.key);
  const wash = STATE_WASH[state];
  const color = STATE_COLOR[state];
  const menu = useMenu();
  return (
    <Box
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          position: "relative",
          minWidth: 0,
          p: 1,
          pb: 1.5,
          borderRadius: 1,
          border: "1px solid",
          borderColor: wash ? color : "transparent",
          bgcolor: wash ?? "transparent",
          transition: `background-color 150ms ${easeOut}, border-color 150ms ${easeOut}`,
          "&:hover": {
            bgcolor: STATE_WASH_HIGH[state] ?? ink.raised,
            borderColor: wash ? color : ink.rule,
          },
        },
        revealSx,
      ]}
    >
      <ButtonBase
        onClick={() => props.onPlay(playlist)}
        aria-label={
          state === "live"
            ? `Pause ${playlist.title}`
            : `Play ${playlist.title}`
        }
        aria-busy={state === "incoming"}
        // The full name on hover, for names too long even for two lines
        title={playlist.title}
        sx={{
          position: "absolute",
          inset: 0,
          borderRadius: 1,
          ...overlayFocus,
        }}
      />
      <Box sx={{ pointerEvents: "none" }}>
        <PlaylistTile name={playlist.title} />
      </Box>
      {/* Two lines, so names that differ only at the end, like "Mysterious
          (Soft)" and "Mysterious (Bold)", can be told apart */}
      <Typography
        sx={{
          mt: 1.25,
          fontWeight: 600,
          fontSize: "0.875rem",
          lineHeight: 1.3,
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
          overflowWrap: "anywhere",
          pointerEvents: "none",
        }}
      >
        {playlist.title}
      </Typography>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          mt: 0.25,
          minHeight: 20,
          pointerEvents: "none",
        }}
      >
        {state === "idle" ? (
          <Typography variant="body2" noWrap sx={{ color: ink.textMuted }}>
            {playlist.detail}
          </Typography>
        ) : (
          <>
            <Lamp state={state} size={8} />
            <Typography variant="body2" sx={{ color, fontWeight: 600 }}>
              {STATE_LABEL[state]}
            </Typography>
          </>
        )}
      </Box>
      <Box sx={{ position: "absolute", top: 12, right: 12 }}>
        <Box
          sx={{ bgcolor: "rgba(10, 15, 24, 0.85)", borderRadius: 1 }}
          className={menu.open ? "row-reveal is-open" : "row-reveal"}
        >
          <NodeActions
            title={playlist.title}
            link={playlist.link}
            showOpen={false}
            menu={menu}
          />
        </Box>
      </Box>
      <PlaylistMenu
        playlist={playlist}
        state={state}
        menu={menu}
        onPlay={props.onPlay}
        onHide={props.onHide}
      />
    </Box>
  );
}

function GridLevel({ nodes, depth, ...props }: ViewProps & { depth: number }) {
  const playlists = nodes.filter(
    (node): node is HomePlaylist => node.type === "playlist",
  );
  const folders = nodes.filter(
    (node): node is HomeFolder => node.type === "folder",
  );
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: depth === 0 ? 0 : 3.5,
      }}
    >
      {playlists.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))",
            gap: 2,
            ...(depth === 0 && { pb: 3.5 }),
          }}
        >
          {playlists.map((playlist) => (
            <PlaylistCard
              key={playlist.key}
              {...props}
              nodes={nodes}
              playlist={playlist}
            />
          ))}
        </Box>
      )}
      {folders.map((folder) => (
        <GridSection
          key={folder.id}
          {...props}
          nodes={nodes}
          folder={folder}
          depth={depth}
        />
      ))}
    </Box>
  );
}

function GridSection({
  folder,
  depth,
  ...props
}: ViewProps & { folder: HomeFolder; depth: number }) {
  const open = props.isOpen(folder.id);
  const inner = folderState(folder.keys, props.stateOf);
  const top = depth === 0;
  const menu = useMenu();
  return (
    <Box
      component="section"
      aria-label={folder.name}
      sx={
        top
          ? {
              py: 3.5,
              borderTop: `1px solid ${ink.rule}`,
              "&:first-of-type": { borderTop: 0, pt: 1 },
            }
          : undefined
      }
    >
      <Box
        onContextMenu={menu.onContextMenu}
        sx={[{ display: "flex", alignItems: "center", gap: 0.5 }, revealSx]}
      >
        <ButtonBase
          onClick={() => props.onToggle(folder.id)}
          aria-expanded={open}
          sx={{
            minWidth: 0,
            gap: 1.25,
            py: 0.5,
            pl: 0.5,
            pr: 1,
            ml: -0.5,
            borderRadius: 1,
            justifyContent: "flex-start",
            "&:hover": { bgcolor: "rgba(232, 236, 243, 0.04)" },
            ...overlayFocus,
          }}
        >
          <Chevron open={open} size={top ? "medium" : "small"} />
          <Typography
            component="h3"
            noWrap
            sx={
              top
                ? {
                    fontFamily: fontFamily.display,
                    fontWeight: 800,
                    fontSize: "1.25rem",
                    lineHeight: 1.2,
                  }
                : { fontWeight: 600, fontSize: "1.0625rem", lineHeight: 1.3 }
            }
          >
            {folder.name}
          </Typography>
          <Typography
            variant="body2"
            noWrap
            sx={{ color: ink.textMuted, flexShrink: 0 }}
          >
            {folder.keys.length}{" "}
            {folder.keys.length === 1 ? "playlist" : "playlists"}
          </Typography>
          {!open && inner !== "idle" && (
            <>
              <Lamp state={inner} size={8} />
              <Box
                component="span"
                sx={{ ...statusSx, color: STATE_COLOR[inner] }}
              >
                {STATE_LABEL[inner]}
              </Box>
            </>
          )}
        </ButtonBase>
        <NodeActions
          title={folder.name}
          link={folder.link}
          folder
          showOpen={false}
          menu={menu}
        />
        <FolderMenu
          folder={folder}
          open={open}
          menu={menu}
          onToggle={props.onToggle}
          onHide={props.onHide}
        />
      </Box>
      {open && (
        <Box
          sx={{
            mt: 2,
            ml: 1.5,
            pl: 2.75,
            borderLeft: `1px solid ${ink.ruleStrong}`,
          }}
        >
          <GridLevel {...props} nodes={folder.children} depth={depth + 1} />
        </Box>
      )}
    </Box>
  );
}

/** The pre-redesign hierarchy: each folder's playlists as cover cards */
export function GridView(props: ViewProps) {
  return (
    <Box sx={{ pt: 3 }}>
      <GridLevel {...props} depth={0} />
    </Box>
  );
}

// --- Columns ------------------------------------------------------------

function ColumnPlaylist({
  playlist,
  level,
  ...props
}: ViewProps & { playlist: HomePlaylist; level: number }) {
  const state = props.stateOf(playlist.key);
  const menu = useMenu();
  return (
    <>
    <ButtonBase
      onClick={() => props.onPlay(playlist)}
      onContextMenu={menu.onContextMenu}
      aria-haspopup="menu"
      aria-label={`${state === "live" ? "Pause" : "Play"} ${playlist.title}`}
      aria-busy={state === "incoming"}
      sx={[
        {
          width: "100%",
          display: "grid",
          gridTemplateColumns: "14px minmax(0, 1fr) auto",
          alignItems: "center",
          columnGap: 1.25,
          minHeight: 34,
          pl: `${8 + level * 16}px`,
          pr: 1,
          borderRadius: 1,
          textAlign: "left",
          transition: `background-color 150ms ${easeOut}`,
          ...overlayFocus,
        },
        washSx(state),
      ]}
    >
      <Lamp state={state} />
      <Typography noWrap sx={{ fontWeight: 500, fontSize: "0.9375rem" }}>
        {playlist.title}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <Status state={state} />
      </Box>
    </ButtonBase>
      <PlaylistMenu
        playlist={playlist}
        state={state}
        menu={menu}
        onPlay={props.onPlay}
        onHide={props.onHide}
      />
    </>
  );
}

function ColumnFolder({
  folder,
  level,
  ...props
}: ViewProps & { folder: HomeFolder; level: number }) {
  const open = props.isOpen(folder.id);
  const inner = folderState(folder.keys, props.stateOf);
  const shown = open ? "idle" : inner;
  const menu = useMenu();
  return (
    <Box>
      <ButtonBase
        onClick={() => props.onToggle(folder.id)}
        onContextMenu={menu.onContextMenu}
        aria-expanded={open}
        sx={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "18px minmax(0, 1fr) auto",
          alignItems: "center",
          columnGap: 1,
          minHeight: 34,
          pl: `${4 + level * 16}px`,
          pr: 1,
          borderRadius: 1,
          textAlign: "left",
          "&:hover": { bgcolor: "rgba(232, 236, 243, 0.04)" },
          ...overlayFocus,
        }}
      >
        <Chevron open={open} size="small" />
        <Typography noWrap sx={{ fontWeight: 600 }}>
          {folder.name}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Status state={shown} />
        </Box>
      </ButtonBase>
      <FolderMenu
        folder={folder}
        open={open}
        menu={menu}
        onToggle={props.onToggle}
        onHide={props.onHide}
      />
      {open && (
        <Box
          sx={{
            position: "relative",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              bottom: 6,
              left: 12 + level * 16,
              width: "1px",
              bgcolor: ink.ruleStrong,
            },
          }}
        >
          <ColumnNodes {...props} nodes={folder.children} level={level + 1} />
        </Box>
      )}
    </Box>
  );
}

function ColumnNodes({
  nodes,
  level,
  ...props
}: ViewProps & { level: number }) {
  return (
    <>
      {nodes.map((node) =>
        node.type === "folder" ? (
          <ColumnFolder
            key={`folder-${node.id}`}
            {...props}
            nodes={nodes}
            folder={node}
            level={level}
          />
        ) : (
          <ColumnPlaylist
            key={node.key}
            {...props}
            nodes={nodes}
            playlist={node}
            level={level}
          />
        ),
      )}
    </>
  );
}

function Column({ folder, ...props }: ViewProps & { folder: HomeFolder }) {
  const open = props.isOpen(folder.id);
  const inner = folderState(folder.keys, props.stateOf);
  const menu = useMenu();
  return (
    <Box
      component="section"
      aria-label={folder.name}
      sx={{ breakInside: "avoid", pb: 2.5 }}
    >
      <FolderMenu
        folder={folder}
        open={open}
        menu={menu}
        onToggle={props.onToggle}
        onHide={props.onHide}
      />
      <ButtonBase
        onClick={() => props.onToggle(folder.id)}
        onContextMenu={menu.onContextMenu}
        aria-expanded={open}
        sx={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "18px minmax(0, 1fr) auto",
          alignItems: "center",
          columnGap: 1,
          minHeight: 40,
          px: 0.5,
          mb: 0.5,
          borderBottom: `1px solid ${ink.ruleStrong}`,
          borderRadius: "6px 6px 0 0",
          textAlign: "left",
          "&:hover": { bgcolor: "rgba(232, 236, 243, 0.04)" },
          ...overlayFocus,
        }}
      >
        <Chevron open={open} size="small" />
        <Typography
          noWrap
          sx={{
            fontFamily: fontFamily.display,
            fontWeight: 800,
            fontSize: "1.0625rem",
          }}
        >
          {folder.name}
        </Typography>
        {!open && inner !== "idle" ? <Status state={inner} /> : <span />}
      </ButtonBase>
      {open && <ColumnNodes {...props} nodes={folder.children} level={0} />}
    </Box>
  );
}

const LOOSE_COLUMN_ID = "__loose";

/** Each top folder a column, so a mood-sorted library fits on one screen */
export function ColumnsView(props: ViewProps) {
  const loose = props.nodes.filter(
    (node): node is HomePlaylist => node.type === "playlist",
  );
  const folders = props.nodes.filter(
    (node): node is HomeFolder => node.type === "folder",
  );
  // Playlists outside any folder get a column of their own
  const columns: HomeFolder[] = [
    ...(loose.length > 0
      ? [
          {
            type: "folder" as const,
            id: LOOSE_COLUMN_ID,
            name: "Playlists",
            children: loose,
            keys: loose.map((p) => p.key),
          },
        ]
      : []),
    ...folders,
  ];
  return (
    <Box sx={{ pt: 2.5, columnWidth: 250, columnGap: 3.5 }}>
      {columns.map((folder) => (
        <Column key={folder.id} {...props} folder={folder} />
      ))}
    </Box>
  );
}

// --- Search -------------------------------------------------------------

export type SearchHit = { playlist: HomePlaylist; path: string[] };

function Highlight({ text, query }: { text: string; query: string }) {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <Box
        component="mark"
        sx={{
          bgcolor: "transparent",
          color: ink.text,
          textDecoration: "underline",
          textDecorationColor: runningLight,
          textUnderlineOffset: "3px",
        }}
      >
        {text.slice(at, at + query.length)}
      </Box>
      {text.slice(at + query.length)}
    </>
  );
}

function SearchRow({
  id,
  playlist,
  path,
  query,
  active,
  state,
  onPlay,
  onHide,
}: {
  id: string;
  playlist: HomePlaylist;
  path: string[];
  query: string;
  active: boolean;
  state: PlayState;
  onPlay: (playlist: HomePlaylist) => void;
  onHide: (item: HiddenItem) => void;
}) {
  const menu = useMenu();
  return (
    <>
    <Box
      id={id}
      role="option"
      aria-selected={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onPlay(playlist)}
      onContextMenu={menu.onContextMenu}
      sx={[
        {
          display: "grid",
          gridTemplateColumns: "14px minmax(0, 1fr) auto 84px",
          alignItems: "center",
          columnGap: 1.25,
          minHeight: 40,
          pl: 1.5,
          pr: 2,
          borderRadius: 1,
          cursor: "pointer",
          outline: active ? `2px solid ${runningLight}` : "none",
          outlineOffset: -2,
        },
        washSx(state),
      ]}
    >
      <Lamp state={state} />
      <Typography noWrap sx={{ fontWeight: 500 }}>
        <Highlight text={playlist.title} query={query} />
      </Typography>
      <Typography variant="body2" noWrap sx={{ color: ink.textMuted }}>
        {path.join(" › ")}
      </Typography>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        <Status state={state} />
      </Box>
    </Box>
      <PlaylistMenu
        playlist={playlist}
        state={state}
        menu={menu}
        onPlay={onPlay}
        onHide={onHide}
      />
    </>
  );
}

/** Matches as one flat list with each playlist's folder path */
export function SearchResults({
  hits,
  query,
  active,
  listId,
  stateOf,
  onPlay,
  onHide,
}: {
  hits: SearchHit[];
  query: string;
  /** The result Enter plays, moved with the arrow keys */
  active: number;
  listId: string;
  stateOf: (key: string) => PlayState;
  onPlay: (playlist: HomePlaylist) => void;
  onHide: (item: HiddenItem) => void;
}) {
  if (hits.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: ink.textSecondary, py: 6 }}>
        No playlist or folder matches “{query}”. Hidden playlists don’t show up
        in search.
      </Typography>
    );
  }
  return (
    <Box id={listId} role="listbox" aria-label="Search results" sx={{ pt: 1 }}>
      {hits.map(({ playlist, path }, index) => (
        <SearchRow
          key={playlist.key}
          id={`${listId}-${index}`}
          playlist={playlist}
          path={path}
          query={query}
          active={index === active}
          state={stateOf(playlist.key)}
          onPlay={onPlay}
          onHide={onHide}
        />
      ))}
    </Box>
  );
}
