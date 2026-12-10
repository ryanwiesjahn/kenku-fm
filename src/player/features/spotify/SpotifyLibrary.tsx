import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Clear from "@mui/icons-material/CloseRounded";
import FolderIcon from "@mui/icons-material/FolderRounded";
import Refresh from "@mui/icons-material/RefreshRounded";
import Search from "@mui/icons-material/SearchRounded";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Link from "@mui/material/Link";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Logout from "@mui/icons-material/LogoutRounded";
import FolderOff from "@mui/icons-material/FolderOffRounded";

import { CardGrid, SectionHeading, SpotifyPage } from "./SpotifyCommon";
import {
  CardSkeleton,
  SpotifyFolderCard,
  SpotifyPlaylistCard,
} from "./SpotifyCards";
import { LibraryNode, useSpotifyLibrary } from "./SpotifyLibraryProvider";
import { useSpotify } from "./SpotifyProvider";

const FOLDERS_PROMPT_KEY = "spotify.foldersPromptDismissed";
const MAX_RECENT_SHOWN = 6;

export function SpotifyLibrary() {
  const navigate = useNavigate();
  const { folderId } = useParams();
  const library = useSpotifyLibrary();
  const { recentPlaylistIds } = useSpotify();
  const [query, setQuery] = useState("");

  const entry = folderId ? library.folders[folderId] : undefined;
  const nodes = entry ? entry.folder.children : library.root;
  const openNode = (node: LibraryNode) =>
    navigate(
      node.type === "folder"
        ? `/spotify/folder/${node.id}`
        : `/spotify/playlist/${node.playlist.id}`
    );

  // Clear the search when moving between folders
  useEffect(() => setQuery(""), [folderId]);

  const search = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!search) return [];
    const matches: LibraryNode[] = Object.values(library.folders)
      .filter(({ folder }) => folder.name.toLowerCase().includes(search))
      .map(({ folder }) => folder);
    for (const playlist of library.playlists) {
      if (playlist.name.toLowerCase().includes(search)) {
        matches.push({ type: "playlist", playlist });
      }
    }
    return matches;
  }, [search, library.folders, library.playlists]);

  const recent = folderId
    ? []
    : recentPlaylistIds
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
      actions={<LibraryActions query={query} onQuery={setQuery} />}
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
            <NodeGrid nodes={results} onOpen={openNode} />
          )}
        </>
      ) : (
        <>
          {!folderId && <FoldersNotice />}
          {recent.length > 0 && (
            <>
              <SectionHeading>Recently played</SectionHeading>
              <NodeGrid
                nodes={recent.map((playlist) => ({ type: "playlist", playlist }))}
                onOpen={openNode}
              />
            </>
          )}
          {recent.length > 0 && <SectionHeading>Your library</SectionHeading>}
          {nodes.length === 0 ? (
            <Typography color="text.secondary">
              {folderId
                ? "This folder is empty."
                : "You don't have any playlists yet. Playlists you create or follow in Spotify show up here."}
            </Typography>
          ) : (
            <NodeGrid nodes={nodes} onOpen={openNode} />
          )}
        </>
      )}
    </SpotifyPage>
  );
}

function NodeGrid({
  nodes,
  onOpen,
}: {
  nodes: LibraryNode[];
  onOpen: (node: LibraryNode) => void;
}) {
  return (
    <CardGrid>
      {nodes.map((node) =>
        node.type === "folder" ? (
          <SpotifyFolderCard
            key={`folder-${node.id}`}
            folder={node}
            onOpen={() => onOpen(node)}
          />
        ) : (
          <SpotifyPlaylistCard
            key={node.playlist.id}
            playlist={node.playlist}
            onOpen={() => onOpen(node)}
          />
        )
      )}
    </CardGrid>
  );
}

function LibraryActions({
  query,
  onQuery,
}: {
  query: string;
  onQuery: (query: string) => void;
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
