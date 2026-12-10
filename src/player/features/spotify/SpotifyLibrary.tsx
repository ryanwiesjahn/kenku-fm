import React, { useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AccountTree from "@mui/icons-material/AccountTreeRounded";
import Clear from "@mui/icons-material/CloseRounded";
import OpenFolder from "@mui/icons-material/FolderOpenRounded";
import GridView from "@mui/icons-material/GridViewRounded";
import Visibility from "@mui/icons-material/VisibilityRounded";
import VisibilityOff from "@mui/icons-material/VisibilityOffRounded";
import FolderIcon from "@mui/icons-material/FolderRounded";
import Refresh from "@mui/icons-material/RefreshRounded";
import Search from "@mui/icons-material/SearchRounded";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Link from "@mui/material/Link";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Logout from "@mui/icons-material/LogoutRounded";
import FolderOff from "@mui/icons-material/FolderOffRounded";

import {
  CardGrid,
  CollapsibleSection,
  Cover,
  ExpandIcon,
  SectionHeading,
  SpotifyPage,
  useStoredState,
} from "./SpotifyCommon";
import {
  CardSkeleton,
  FolderCover,
  folderSummary,
  SpotifyFolderCard,
  SpotifyPlaylistCard,
} from "./SpotifyCards";
import { playlistImage } from "./spotifyApi";
import {
  HiddenItem,
  LibraryFolder,
  LibraryNode,
  useSpotifyLibrary,
} from "./SpotifyLibraryProvider";
import { useSpotify } from "./SpotifyProvider";

const FOLDERS_PROMPT_KEY = "spotify.foldersPromptDismissed";
const VIEW_KEY = "spotify.libraryView";
const RECENT_OPEN_KEY = "spotify.recentOpen";
const COLLAPSED_FOLDERS_KEY = "spotify.collapsedFolders";
const MAX_RECENT_SHOWN = 6;

/** Browse one folder at a time, or every playlist under its folders */
type LibraryView = "folders" | "all";

const isView = (value: unknown): value is LibraryView =>
  value === "folders" || value === "all";
const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export function SpotifyLibrary() {
  const navigate = useNavigate();
  const { folderId } = useParams();
  const library = useSpotifyLibrary();
  const { recentPlaylistIds } = useSpotify();
  const [query, setQuery] = useState("");
  const [storedView, setView] = useStoredState<LibraryView>(VIEW_KEY, "folders", isView);
  const [recentOpen, setRecentOpen] = useStoredState(RECENT_OPEN_KEY, true);
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const [justHidden, setJustHidden] = useState<HiddenItem | null>(null);

  // Without folders the two views are the same, so there's nothing to pick
  const hasFolders = Object.keys(library.folders).length > 0;
  const view = hasFolders ? storedView : "folders";

  const entry = folderId ? library.folders[folderId] : undefined;
  const nodes = entry ? entry.folder.children : library.root;
  const openNode = (node: LibraryNode) =>
    navigate(
      node.type === "folder"
        ? `/spotify/folder/${node.id}`
        : `/spotify/playlist/${node.playlist.id}`
    );
  const hideNode = (node: LibraryNode) => {
    const item: HiddenItem =
      node.type === "folder"
        ? { type: "folder", id: node.id, name: node.name }
        : { type: "playlist", id: node.playlist.id, name: node.playlist.name };
    library.hide(item);
    setJustHidden(item);
  };

  // Clear the search when moving between folders
  useEffect(() => setQuery(""), [folderId]);

  const search = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!search) return [];
    const matches: LibraryNode[] = Object.values(library.folders)
      .filter(
        ({ folder, hidden }) =>
          !hidden && folder.playlistCount > 0 && folder.name.toLowerCase().includes(search)
      )
      .map(({ folder }) => folder);
    for (const playlist of library.playlists) {
      if (
        library.isPlaylistVisible(playlist.id) &&
        playlist.name.toLowerCase().includes(search)
      ) {
        matches.push({ type: "playlist", playlist });
      }
    }
    return matches;
  }, [search, library.folders, library.playlists, library.isPlaylistVisible]);

  const recent = folderId
    ? []
    : recentPlaylistIds
        .filter(library.isPlaylistVisible)
        .map((id) => library.playlistsById[id])
        .filter(Boolean)
        .slice(0, MAX_RECENT_SHOWN);

  // A folder that's gone, e.g. after the folders were turned off
  if (folderId && !entry && library.status === "ready" && library.foldersStatus !== "loading") {
    return (
      <SpotifyPage title="Folder not found" onBack={() => navigate("/spotify")}>
        <Typography color="text.secondary">
          This folder isn't in your library anymore.
        </Typography>
        <Button sx={{ mt: 2 }} onClick={() => navigate("/spotify")}>
          Go to your library
        </Button>
      </SpotifyPage>
    );
  }

  const parent = entry?.path[entry.path.length - 1];
  const goUp = () =>
    navigate(folderId ? (parent ? `/spotify/folder/${parent.id}` : "/spotify") : "/");

  const libraryContent =
    nodes.length === 0 ? (
      <Typography color="text.secondary">
        {folderId
          ? "This folder is empty."
          : library.hidden.length > 0
            ? "Everything in your library is hidden."
            : "You don't have any playlists yet. Playlists you create or follow in Spotify show up here."}
      </Typography>
    ) : view === "all" ? (
      <LibraryOutline nodes={nodes} onOpen={openNode} onHide={hideNode} />
    ) : (
      <NodeGrid nodes={nodes} onOpen={openNode} onHide={hideNode} />
    );

  return (
    <SpotifyPage
      title={entry ? entry.folder.name : "Spotify"}
      onBack={goUp}
      below={
        entry && (
          <Breadcrumbs aria-label="Folders" sx={{ mt: 0.5 }} maxItems={5}>
            <Link component="button" underline="hover" color="text.secondary" onClick={() => navigate("/spotify")}>
              Library
            </Link>
            {entry.path.map((folder) => (
              <Link
                key={folder.id}
                component="button"
                underline="hover"
                color="text.secondary"
                onClick={() => navigate(`/spotify/folder/${folder.id}`)}
              >
                {folder.name}
              </Link>
            ))}
            <Typography color="text.primary" aria-current="page">
              {entry.folder.name}
            </Typography>
          </Breadcrumbs>
        )
      }
      actions={
        <LibraryActions
          query={query}
          onQuery={setQuery}
          view={hasFolders ? view : undefined}
          onView={setView}
          onShowHidden={() => setHiddenOpen(true)}
        />
      }
    >
      {library.status === "error" ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={library.refresh}>
              Try again
            </Button>
          }
        >
          Couldn't load your playlists. {library.error}
        </Alert>
      ) : library.status === "loading" ? (
        <CardGrid>
          {Array.from({ length: 10 }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </CardGrid>
      ) : search ? (
        <>
          <SectionHeading>Results</SectionHeading>
          {results.length === 0 ? (
            <Typography color="text.secondary">
              No playlists or folders match “{query.trim()}”.
            </Typography>
          ) : (
            <NodeGrid nodes={results} onOpen={openNode} onHide={hideNode} />
          )}
        </>
      ) : (
        <>
          {!folderId && <FoldersNotice />}
          {recent.length > 0 ? (
            <>
              <CollapsibleSection
                title="Recently played"
                open={recentOpen}
                onToggle={setRecentOpen}
              >
                <NodeGrid
                  nodes={recent.map((playlist) => ({ type: "playlist", playlist }))}
                  onOpen={openNode}
                  onHide={hideNode}
                />
              </CollapsibleSection>
              <SectionHeading>Your library</SectionHeading>
              {libraryContent}
            </>
          ) : (
            libraryContent
          )}
          {!folderId && library.hidden.length > 0 && (
            <Box sx={{ mt: 4, display: "flex", justifyContent: "center" }}>
              <Button
                size="small"
                color="inherit"
                startIcon={<VisibilityOff fontSize="small" />}
                onClick={() => setHiddenOpen(true)}
                sx={{ color: "text.secondary" }}
              >
                {library.hidden.length} hidden from your library
              </Button>
            </Box>
          )}
        </>
      )}
      <HiddenDialog open={hiddenOpen} onClose={() => setHiddenOpen(false)} />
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
            color="primary"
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
    </SpotifyPage>
  );
}

function NodeGrid({
  nodes,
  onOpen,
  onHide,
}: {
  nodes: LibraryNode[];
  onOpen: (node: LibraryNode) => void;
  onHide: (node: LibraryNode) => void;
}) {
  return (
    <CardGrid>
      {nodes.map((node) =>
        node.type === "folder" ? (
          <SpotifyFolderCard
            key={`folder-${node.id}`}
            folder={node}
            onOpen={() => onOpen(node)}
            onHide={() => onHide(node)}
          />
        ) : (
          <SpotifyPlaylistCard
            key={node.playlist.id}
            playlist={node.playlist}
            onOpen={() => onOpen(node)}
            onHide={() => onHide(node)}
          />
        )
      )}
    </CardGrid>
  );
}

/**
 * Every playlist at once: a folder's own playlists, then a section for each
 * folder inside it, nested under a guide line.
 */
function LibraryOutline({
  nodes,
  onOpen,
  onHide,
}: {
  nodes: LibraryNode[];
  onOpen: (node: LibraryNode) => void;
  onHide: (node: LibraryNode) => void;
}) {
  const [collapsed, setCollapsed] = useStoredState<string[]>(
    COLLAPSED_FOLDERS_KEY,
    [],
    isStringList
  );
  const toggle = (id: string) =>
    setCollapsed(
      collapsed.includes(id)
        ? collapsed.filter((other) => other !== id)
        : [...collapsed, id]
    );

  function renderLevel(level: LibraryNode[], depth: number): React.ReactNode {
    const playlists = level.filter((node) => node.type === "playlist");
    const folders = level.filter(
      (node): node is LibraryFolder => node.type === "folder"
    );
    return (
      <Stack gap={depth === 0 ? 5 : 3}>
        {playlists.length > 0 && (
          <NodeGrid nodes={playlists} onOpen={onOpen} onHide={onHide} />
        )}
        {folders.map((folder) => {
          const open = !collapsed.includes(folder.id);
          return (
            <FolderSection
              key={folder.id}
              folder={folder}
              depth={depth}
              open={open}
              onToggle={() => toggle(folder.id)}
              onOpen={() => onOpen(folder)}
              onHide={() => onHide(folder)}
            >
              {renderLevel(folder.children, depth + 1)}
            </FolderSection>
          );
        })}
      </Stack>
    );
  }

  return <>{renderLevel(nodes, 0)}</>;
}

/**
 * A folder emoji at the start of a name ("📁 Combat") would sit next to the
 * section's own folder icon, so leave it off. Names that are only the emoji
 * keep it.
 */
// 📁, 📂 and 🗂️, as surrogate pairs since the build targets ES5
const LEADING_FOLDER_EMOJI = /^(?:📁|📂|🗂️?)\s*/;

function withoutFolderEmoji(name: string) {
  return name.replace(LEADING_FOLDER_EMOJI, "") || name;
}

function FolderSection({
  folder,
  depth,
  open,
  onToggle,
  onOpen,
  onHide,
  children,
}: {
  folder: LibraryFolder;
  depth: number;
  open: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onHide: () => void;
  children: React.ReactNode;
}) {
  const contentId = useId();
  const variant = depth === 0 ? "h5" : depth === 1 ? "h6" : "subtitle1";
  return (
    <Box component="section" aria-label={folder.name}>
      <Stack
        direction="row"
        alignItems="center"
        gap={0.5}
        sx={{
          "&:hover .folder-actions, &:focus-within .folder-actions": { opacity: 1 },
        }}
      >
        <ButtonBase
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={contentId}
          sx={{
            minWidth: 0,
            gap: 1,
            py: 0.5,
            pr: 1,
            borderRadius: 1,
            justifyContent: "flex-start",
            "&:hover .MuiSvgIcon-root": { color: "text.primary" },
          }}
        >
          <ExpandIcon open={open} fontSize={depth === 0 ? "medium" : "small"} />
          <FolderIcon
            fontSize={depth === 0 ? "medium" : "small"}
            sx={{ color: "primary.main !important" }}
          />
          <Typography variant={variant} component="h3" noWrap sx={{ fontWeight: 600 }}>
            {withoutFolderEmoji(folder.name)}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ flexShrink: 0 }}>
            {folderSummary(folder)}
          </Typography>
        </ButtonBase>
        <Stack
          direction="row"
          className="folder-actions"
          sx={{
            opacity: 0,
            transition: "opacity 200ms",
            "@media (hover: none)": { opacity: 1 },
          }}
        >
          <Tooltip title="Open folder">
            <IconButton size="small" aria-label={`Open folder ${folder.name}`} onClick={onOpen}>
              <OpenFolder fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Hide from library">
            <IconButton size="small" aria-label={`Hide folder ${folder.name}`} onClick={onHide}>
              <VisibilityOff fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
      <Collapse in={open} id={contentId}>
        <Box
          sx={{
            mt: 2,
            // Line up the guide with the chevron above it
            ml: depth === 0 ? 1.5 : 1.25,
            pl: depth === 0 ? 2.5 : 2.25,
            borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          {children}
        </Box>
      </Collapse>
    </Box>
  );
}

/** Lists what's hidden from the library, to bring it back */
function HiddenDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const library = useSpotifyLibrary();
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Hidden from your library</DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {library.hidden.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 3 }}>
            Nothing is hidden. Hide a playlist or folder from its menu, or by
            right-clicking it.
          </Typography>
        ) : (
          <List disablePadding>
            {library.hidden.map((item) => {
              const playlist =
                item.type === "playlist" ? library.playlistsById[item.id] : undefined;
              const folder =
                item.type === "folder" ? library.folders[item.id]?.folder : undefined;
              const missing = !playlist && !folder;
              const kind = item.type === "folder" ? "Folder" : "Playlist";
              return (
                <ListItem
                  key={`${item.type}-${item.id}`}
                  secondaryAction={
                    <Button
                      size="small"
                      startIcon={<Visibility fontSize="small" />}
                      onClick={() => library.unhide(item)}
                    >
                      Unhide
                    </Button>
                  }
                  sx={{ pr: 14 }}
                >
                  <ListItemAvatar sx={{ minWidth: 56 }}>
                    {folder && folder.playlistCount > 0 ? (
                      <Box sx={{ width: 40 }}>
                        <FolderCover folder={folder} />
                      </Box>
                    ) : (
                      <Cover
                        size={40}
                        radius={1}
                        folder={item.type === "folder"}
                        src={playlist ? playlistImage(playlist, true) : undefined}
                      />
                    )}
                  </ListItemAvatar>
                  <ListItemText
                    primary={playlist?.name ?? folder?.name ?? item.name}
                    secondary={
                      missing
                        ? `${kind} · Not in your library right now`
                        : folder
                          ? `${kind} · ${folderSummary(folder)}`
                          : kind
                    }
                    slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                  />
                </ListItem>
              );
            })}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        {library.hidden.length > 0 && (
          <Button color="inherit" onClick={library.unhideAll} sx={{ mr: "auto" }}>
            Unhide all
          </Button>
        )}
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}

function LibraryActions({
  query,
  onQuery,
  view,
  onView,
  onShowHidden,
}: {
  query: string;
  onQuery: (query: string) => void;
  /** Leave out when there's no choice of view */
  view?: LibraryView;
  onView: (view: LibraryView) => void;
  onShowHidden: () => void;
}) {
  const library = useSpotifyLibrary();
  const { deviceId, logout } = useSpotify();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const user = library.user;
  const name = user?.display_name || user?.id || "Spotify";

  return (
    <>
      {!deviceId && (
        <Tooltip title="Kenku FM is connecting to Spotify">
          <Stack direction="row" alignItems="center" gap={1} sx={{ mr: 1 }}>
            <CircularProgress size={14} />
            <Typography variant="body2" color="text.secondary" noWrap>
              Connecting…
            </Typography>
          </Stack>
        </Tooltip>
      )}
      <TextField
        size="small"
        placeholder="Search playlists"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onQuery("");
        }}
        sx={{ width: { xs: 160, md: 240 } }}
        slotProps={{
          htmlInput: { "aria-label": "Search playlists" },
          input: {
            sx: { borderRadius: 5 },
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconButton size="small" aria-label="Clear search" onClick={() => onQuery("")} edge="end">
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          },
        }}
      />
      {view && (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={view}
          onChange={(_, next) => next && onView(next)}
          aria-label="Library view"
          sx={{ "& .MuiToggleButton-root": { px: 1.25 } }}
        >
          <ToggleButton value="folders" aria-label="Browse folders">
            <Tooltip title="Browse folders">
              <GridView fontSize="small" />
            </Tooltip>
          </ToggleButton>
          <ToggleButton value="all" aria-label="All playlists by folder">
            <Tooltip title="All playlists by folder">
              <AccountTree fontSize="small" />
            </Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>
      )}
      <Tooltip title="Refresh">
        <span>
          <IconButton
            aria-label="Refresh"
            onClick={library.refresh}
            disabled={library.status === "loading"}
          >
            <Refresh />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={name}>
        <IconButton
          aria-label="Account"
          onClick={(event) => setMenuAnchor(event.currentTarget)}
          sx={{ p: 0.5 }}
        >
          <Avatar
            src={user?.images?.[0]?.url}
            alt={name}
            sx={{ width: 32, height: 32, fontSize: "0.875rem" }}
          >
            {name[0]?.toUpperCase()}
          </Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Logged in as
          </Typography>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            onShowHidden();
          }}
        >
          <ListItemIcon>
            <VisibilityOff fontSize="small" />
          </ListItemIcon>
          <ListItemText>Hidden playlists</ListItemText>
          {library.hidden.length > 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
              {library.hidden.length}
            </Typography>
          )}
        </MenuItem>
        {library.foldersStatus === "off" ? (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              library.enableFolders();
            }}
          >
            <ListItemIcon>
              <FolderIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Show playlist folders</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              library.disableFolders();
            }}
          >
            <ListItemIcon>
              <FolderOff fontSize="small" />
            </ListItemIcon>
            <ListItemText>Hide playlist folders</ListItemText>
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            logout();
          }}
        >
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          <ListItemText>Log out</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}

/** Offers the folders login, and explains when it isn't working */
function FoldersNotice() {
  const library = useSpotifyLibrary();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(FOLDERS_PROMPT_KEY) === "true"
  );

  if (library.foldersStatus === "error") {
    return (
      <Alert
        severity="warning"
        sx={{ mb: 3 }}
        action={
          <Stack direction="row" gap={1}>
            <Button color="inherit" size="small" onClick={library.refresh}>
              Try again
            </Button>
            <Button color="inherit" size="small" onClick={library.disableFolders}>
              Turn off
            </Button>
          </Stack>
        }
      >
        Couldn't load your playlist folders, so playlists are shown without
        them. {library.foldersError}
      </Alert>
    );
  }

  if (library.foldersStatus === "mismatch") {
    return (
      <Alert
        severity="warning"
        sx={{ mb: 3 }}
        action={
          <Stack direction="row" gap={1}>
            <Button color="inherit" size="small" onClick={library.enableFolders}>
              Sign in again
            </Button>
            <Button color="inherit" size="small" onClick={library.disableFolders}>
              Turn off
            </Button>
          </Stack>
        }
      >
        Folders are signed in to a different Spotify account than the one
        playing music. Sign in to folders with the same account
        {library.user?.display_name ? ` (${library.user.display_name})` : ""}.
      </Alert>
    );
  }

  if (library.foldersStatus !== "off" || dismissed) {
    return null;
  }

  function dismiss() {
    localStorage.setItem(FOLDERS_PROMPT_KEY, "true");
    setDismissed(true);
  }

  return (
    <Paper
      sx={{
        mb: 3,
        p: 2,
        display: "flex",
        alignItems: "center",
        gap: 2,
        flexWrap: "wrap",
      }}
    >
      <FolderIcon sx={{ color: "primary.main" }} />
      <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>
          Browse your playlists in their folders
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Spotify doesn't share folders with apps, so Kenku FM reads them by
          signing in through Spotify's own app login. This sign-in is only used
          to read your folders, and Spotify doesn't officially support it.
        </Typography>
      </Box>
      <Stack direction="row" gap={1}>
        <Button onClick={dismiss}>Not now</Button>
        <Button variant="contained" onClick={library.enableFolders}>
          Show folders
        </Button>
      </Stack>
    </Paper>
  );
}
