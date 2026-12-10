import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import Search from "@mui/icons-material/SearchRounded";
import UnfoldLess from "@mui/icons-material/UnfoldLessRounded";
import UnfoldMore from "@mui/icons-material/UnfoldMoreRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { easeOut, ink, runningLight } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { PLAYER_BAR_SPACE } from "../player/playerBarSpace";
import { Keycap } from "../../common/page";
import { useMenu } from "../../common/useMenu";
import { useStoredState } from "../spotify/SpotifyCommon";
import {
  HiddenItem,
  useSpotifyLibrary,
} from "../spotify/SpotifyLibraryProvider";
import { useSpotify } from "../spotify/SpotifyProvider";
import { Lamp, STATE_WASH } from "./Lamp";
import {
  flattenTree,
  folderIds,
  HomeNode,
  HomePlaylist,
  useHomeTree,
} from "./libraryTree";
import {
  ColumnsView,
  GridView,
  ListView,
  PlaylistMenu,
  SearchResults,
  ViewProps,
} from "./LibraryViews";
import { PlayState, usePlay, usePlayStateOf } from "./PlayProvider";
import { sourceKey } from "./source";

type HomeView = "list" | "grid" | "columns";

const VIEW_KEY = "library.view";
const COLLAPSED_KEY = "library.collapsedFolders";

const VIEWS: { value: HomeView; label: string }[] = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "columns", label: "Columns" },
];

const isView = (value: unknown): value is HomeView =>
  value === "list" || value === "grid" || value === "columns";
const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** The home: the whole library to play from, in folders that fold */
export function LibraryHome() {
  const navigate = useNavigate();
  const tree = useHomeTree();
  const library = useSpotifyLibrary();
  const { loggedIn } = useSpotify();
  const { play, togglePlaying } = usePlay();
  const stateOf = usePlayStateOf();

  const [view, setView] = useStoredState<HomeView>(VIEW_KEY, "list", isView);
  const [collapsed, setCollapsed] = useStoredState<string[]>(
    COLLAPSED_KEY,
    [],
    isStringList,
  );
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [justHidden, setJustHidden] = useState<HiddenItem | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed]);
  const isOpen = useCallback(
    (id: string) => !collapsedSet.has(id),
    [collapsedSet],
  );
  const onToggle = useCallback(
    (id: string) =>
      setCollapsed(
        collapsedSet.has(id)
          ? collapsed.filter((other) => other !== id)
          : [...collapsed, id],
      ),
    [collapsed, collapsedSet, setCollapsed],
  );

  const onPlay = useCallback(
    (playlist: HomePlaylist) => {
      const state = stateOf(playlist.key);
      if (state === "incoming") return;
      if (state === "live" || state === "paused") togglePlaying();
      else play(playlist.source);
    },
    [stateOf, togglePlaying, play],
  );

  const onHide = useCallback(
    (item: HiddenItem) => {
      library.hide(item);
      setJustHidden(item);
    },
    [library.hide],
  );

  // ⌘K finds a playlist from anywhere on the page
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const search = query.trim();
  const hits = useMemo(() => {
    if (!search) return [];
    const needle = search.toLowerCase();
    return flattenTree(tree).filter(
      ({ playlist, path }) =>
        playlist.title.toLowerCase().includes(needle) ||
        path.some((folder) => folder.toLowerCase().includes(needle)),
    );
  }, [tree, search]);

  useEffect(() => setActive(0), [search]);

  function clearSearch() {
    setQuery("");
    searchRef.current?.blur();
  }

  function handleSearchKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, hits.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && hits[active]) {
      event.preventDefault();
      onPlay(hits[active].playlist);
      clearSearch();
    } else if (event.key === "Escape") {
      clearSearch();
    }
  }

  const viewProps: ViewProps = {
    nodes: tree,
    isOpen,
    onToggle,
    stateOf,
    onPlay,
    onHide,
  };
  const loading = loggedIn && library.status === "loading";
  const allFolders = useMemo(() => folderIds(tree), [tree]);

  return (
    <Box
      sx={{ px: { xs: 2.5, md: 4 }, pb: PLAYER_BAR_SPACE, minHeight: "100vh" }}
    >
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
          pt: 2.5,
          pb: 2,
          bgcolor: ink.ground,
          borderBottom: `1px solid ${ink.ruleStrong}`,
        }}
      >
        <Typography
          variant="h3"
          component="h1"
          sx={{ mr: 1, "@media (max-width: 760px)": { display: "none" } }}
        >
          Library
        </Typography>
        <Box
          sx={{
            flex: "1 1 240px",
            maxWidth: 460,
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
          <InputBase
            inputRef={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKey}
            placeholder="Find a playlist"
            inputProps={{
              "aria-label": "Find a playlist",
              role: "combobox",
              "aria-expanded": Boolean(search),
              "aria-controls": listId,
              "aria-activedescendant":
                search && hits[active] ? `${listId}-${active}` : undefined,
            }}
            sx={{ flex: 1, minWidth: 0, color: ink.text }}
          />
          <Keycap>⌘</Keycap>
          <Keycap>K</Keycap>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: "auto" }}>
          <Box
            role="group"
            aria-label="Layout"
            sx={{
              display: "inline-flex",
              p: "2px",
              border: `1px solid ${ink.ruleStrong}`,
              borderRadius: 1,
            }}
          >
            {VIEWS.map((option) => (
              <ButtonBase
                key={option.value}
                aria-pressed={view === option.value}
                onClick={() => setView(option.value)}
                sx={{
                  height: 30,
                  px: 1.5,
                  borderRadius: "4px",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  color: view === option.value ? ink.text : ink.textSecondary,
                  bgcolor:
                    view === option.value ? ink.raisedHigh : "transparent",
                  transition: `background-color 150ms ${easeOut}`,
                  "&:hover": { color: ink.text },
                  "&.Mui-focusVisible": {
                    outline: `2px solid ${runningLight}`,
                    outlineOffset: 1,
                  },
                }}
              >
                {option.label}
              </ButtonBase>
            ))}
          </Box>
          <Tooltip title="Expand all">
            <IconButton
              aria-label="Expand all folders"
              onClick={() => setCollapsed([])}
            >
              <UnfoldMore fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Collapse all">
            <IconButton
              aria-label="Collapse all folders"
              onClick={() => setCollapsed(allFolders)}
            >
              <UnfoldLess fontSize="small" />
            </IconButton>
          </Tooltip>
          <IconButton
            aria-label="More"
            aria-haspopup="menu"
            onClick={(event) => setMenu(event.currentTarget)}
          >
            <MoreHoriz />
          </IconButton>
          <Menu
            anchorEl={menu}
            open={Boolean(menu)}
            onClose={() => setMenu(null)}
          >
            <MenuItem onClick={() => navigate("/spotify")}>
              Spotify account and hidden playlists
            </MenuItem>
          </Menu>
        </Box>
      </Box>

      <RecentStrip
        tree={tree}
        stateOf={stateOf}
        onPlay={onPlay}
        onHide={onHide}
      />

      <Notices />

      {search ? (
        <SearchResults
          hits={hits}
          query={search}
          active={active}
          listId={listId}
          stateOf={stateOf}
          onPlay={(playlist) => {
            onPlay(playlist);
            clearSearch();
          }}
          onHide={onHide}
        />
      ) : view === "grid" ? (
        <GridView {...viewProps} />
      ) : view === "columns" ? (
        <ColumnsView {...viewProps} />
      ) : (
        <ListView {...viewProps} />
      )}

      {loading && !search && <SkeletonRows />}

      <Snackbar
        open={Boolean(justHidden)}
        autoHideDuration={5000}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setJustHidden(null);
        }}
        message={justHidden ? `Hid “${justHidden.name}”` : ""}
        // The player bar has the bottom of the window
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => {
              if (justHidden) library.unhide(justHidden);
              setJustHidden(null);
            }}
          >
            Undo
          </Button>
        }
      />
    </Box>
  );
}

/** What's been played lately, the current playlist first */
function RecentStrip({
  tree,
  stateOf,
  onPlay,
  onHide,
}: {
  tree: HomeNode[];
  stateOf: (key: string) => PlayState;
  onPlay: (playlist: HomePlaylist) => void;
  onHide: (item: HiddenItem) => void;
}) {
  const { recent, clearRecent } = usePlay();
  const library = useSpotifyLibrary();
  const playlists = useSelector(
    (state: RootState) => state.playlists.playlists.byId,
  );
  const inLibrary = useMemo(
    () =>
      new Map(
        flattenTree(tree).map(({ playlist }) => [playlist.key, playlist]),
      ),
    [tree],
  );

  // Hidden playlists drop out of the tree but can still be in Recent
  const items = recent
    .map((source): HomePlaylist | undefined => {
      const key = sourceKey(source);
      const found = inLibrary.get(key);
      if (found) return found;
      if (source.type === "spotify") {
        const title =
          library.playlistsById[source.playlistId]?.name ?? source.name;
        if (!title) return undefined;
        return {
          type: "playlist",
          key,
          source,
          title,
          detail: "Spotify",
          link: `/spotify/playlist/${source.playlistId}`,
        };
      }
      const local = playlists[source.playlistId];
      if (!local) return undefined;
      return {
        type: "playlist",
        key,
        source,
        title: local.title,
        detail: "",
        link: `/playlists/${local.id}`,
      };
    })
    .filter((item): item is HomePlaylist => Boolean(item));

  if (items.length === 0) return null;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        py: 1.75,
        borderBottom: `1px solid ${ink.rule}`,
      }}
    >
      <Typography
        component="span"
        id="recent-label"
        sx={{
          flexShrink: 0,
          fontSize: "0.6875rem",
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: ink.textMuted,
        }}
      >
        Recent
      </Typography>
      <Box
        component="nav"
        aria-labelledby="recent-label"
        sx={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          overflowX: "auto",
          scrollbarWidth: "none",
          // Fade the chips out under the Clear button rather than cut them
          maskImage:
            "linear-gradient(to right, black calc(100% - 24px), transparent)",
          pr: 3,
        }}
      >
        {items.map((playlist) => (
          <RecentChip
            key={playlist.key}
            playlist={playlist}
            state={stateOf(playlist.key)}
            onPlay={onPlay}
            onHide={onHide}
          />
        ))}
      </Box>
      <Button
        size="small"
        onClick={clearRecent}
        sx={{ flexShrink: 0, color: ink.textSecondary, minWidth: 0, px: 1.25 }}
      >
        Clear
      </Button>
    </Box>
  );
}

function RecentChip({
  playlist,
  state,
  onPlay,
  onHide,
}: {
  playlist: HomePlaylist;
  state: PlayState;
  onPlay: (playlist: HomePlaylist) => void;
  onHide: (item: HiddenItem) => void;
}) {
  const menu = useMenu();
  const wash = STATE_WASH[state];
  return (
    <>
      <ButtonBase
        onClick={() => onPlay(playlist)}
        onContextMenu={menu.onContextMenu}
        aria-busy={state === "incoming"}
        sx={{
          flexShrink: 0,
          gap: 1,
          height: 32,
          pl: 1.25,
          pr: 1.5,
          border: `1px solid ${wash ? "transparent" : ink.rule}`,
          borderRadius: 1,
          bgcolor: wash ?? ink.raised,
          fontSize: "0.8125rem",
          fontWeight: 600,
          transition: `background-color 150ms ${easeOut}, border-color 150ms ${easeOut}`,
          "&:hover": {
            bgcolor: wash ?? ink.raisedHigh,
            borderColor: wash ? "transparent" : ink.ruleStrong,
          },
          "&.Mui-focusVisible": {
            outline: `2px solid ${runningLight}`,
            outlineOffset: -2,
          },
        }}
      >
        <Lamp state={state} size={8} />
        {playlist.title}
      </ButtonBase>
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

function Notice({
  text,
  action,
  onAction,
}: {
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        py: 2,
        borderBottom: `1px solid ${ink.rule}`,
      }}
    >
      <Typography
        variant="body2"
        sx={{ color: ink.textSecondary, flexGrow: 1, maxWidth: 560 }}
      >
        {text}
      </Typography>
      <Button size="small" variant="outlined" onClick={onAction}>
        {action}
      </Button>
    </Box>
  );
}

/** Why the library might be missing something, and the fix */
function Notices() {
  const navigate = useNavigate();
  const library = useSpotifyLibrary();
  const { loggedIn } = useSpotify();

  if (loggedIn === false) {
    return (
      <Notice
        text="Sign in to Spotify to play your Spotify playlists from here."
        action="Open Spotify"
        onAction={() => navigate("/spotify")}
      />
    );
  }
  if (!loggedIn) return null;
  if (library.status === "error") {
    return (
      <Notice
        text="Your Spotify playlists didn't load."
        action="Try again"
        onAction={library.refresh}
      />
    );
  }
  if (library.status !== "ready") return null;
  if (library.foldersStatus === "off") {
    return (
      <Notice
        text="Your playlists are showing without their Spotify folders. Set up folders to sort them here the way they're sorted in Spotify."
        action="Set up folders"
        onAction={() => navigate("/spotify")}
      />
    );
  }
  if (
    library.foldersStatus === "mismatch" ||
    library.foldersStatus === "error"
  ) {
    return (
      <Notice
        text={
          library.foldersError ??
          "Your Spotify folders didn't load, so playlists are showing without them."
        }
        action="Open Spotify"
        onAction={() => navigate("/spotify")}
      />
    );
  }
  return null;
}

function SkeletonRows() {
  return (
    <Box aria-hidden sx={{ pt: 1 }}>
      {Array.from({ length: 6 }, (_, index) => (
        <Box
          key={index}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            height: 40,
            pl: 4.5,
          }}
        >
          <Skeleton variant="circular" width={12} height={12} />
          <Skeleton width={`${30 + ((index * 17) % 25)}%`} />
        </Box>
      ))}
    </Box>
  );
}
