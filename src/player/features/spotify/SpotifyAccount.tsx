import React from "react";
import { useNavigate } from "react-router-dom";

import Logout from "@mui/icons-material/LogoutRounded";
import Refresh from "@mui/icons-material/RefreshRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";

import { fontFamily, ink, lamp } from "../../../renderer/app/tokens";
import { idleHover, Page, PageHeader, plural, statusSx } from "../../common/page";
import { playlistImage } from "./spotifyApi";
import { Cover } from "./SpotifyCommon";
import { HiddenItem, LibraryFolder, useSpotifyLibrary } from "./SpotifyLibraryProvider";
import { useSpotify } from "./SpotifyProvider";

const sectionTitleSx = {
  fontFamily: fontFamily.display,
  fontWeight: 800,
  fontSize: "1.0625rem",
  lineHeight: 1.3,
} as const;

/** "12 playlists · 2 folders" */
function folderSummary(folder: LibraryFolder) {
  const folders = folder.children.filter((child) => child.type === "folder").length;
  const parts = [plural(folder.playlistCount, "playlist")];
  if (folders > 0) parts.push(plural(folders, "folder"));
  return parts.join(" · ");
}

function Section({
  title,
  detail,
  action,
  children,
}: {
  title: string;
  detail?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box component="section" sx={{ py: 3, borderBottom: `1px solid ${ink.rule}` }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: 1.5 }}>
        <Typography component="h2" sx={sectionTitleSx}>
          {title}
        </Typography>
        {detail && (
          <Typography variant="body2" sx={{ color: ink.textMuted }}>
            {detail}
          </Typography>
        )}
        {action && <Box sx={{ ml: "auto" }}>{action}</Box>}
      </Box>
      {children}
    </Box>
  );
}

function Status({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <Box component="span" sx={{ ...statusSx, color }}>
      {children}
    </Box>
  );
}

/**
 * The Spotify account: who's signed in, playlist folders, and what's been
 * hidden from the Library. Browsing happens in the Library itself.
 */
export function SpotifyAccount() {
  const navigate = useNavigate();
  const library = useSpotifyLibrary();
  const { deviceId, logout } = useSpotify();
  const user = library.user;
  const name = user?.display_name || user?.id || "Spotify";

  return (
    <Page>
      <PageHeader title="Spotify" onBack={() => navigate("/")} backLabel="Library" />
      <Box sx={{ maxWidth: 720 }}>
        <Section title="Account">
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Avatar
              src={user?.images?.[0]?.url}
              alt=""
              sx={{ width: 44, height: 44, bgcolor: ink.raisedHigh, color: ink.text }}
            >
              {name[0]?.toUpperCase()}
            </Avatar>
            <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
              <Typography noWrap sx={{ fontWeight: 600 }}>
                {name}
              </Typography>
              {deviceId ? (
                <Status color={lamp.go}>Connected</Status>
              ) : (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CircularProgress size={10} sx={{ color: lamp.start }} />
                  <Status color={lamp.start}>Connecting</Status>
                </Box>
              )}
            </Box>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={library.refresh}
              disabled={library.status === "loading"}
            >
              {library.status === "loading" ? "Refreshing…" : "Refresh library"}
            </Button>
            <Button variant="outlined" startIcon={<Logout />} onClick={logout}>
              Log out
            </Button>
          </Box>
          <Typography variant="body2" sx={{ color: ink.textSecondary, mt: 2 }}>
            Playback needs Spotify Premium. Your playlists appear in the
            Library alongside your local ones.
          </Typography>
        </Section>

        <FoldersSection />

        <Section
          title="Hidden from the Library"
          detail={library.hidden.length > 0 ? plural(library.hidden.length, "item") : undefined}
          action={
            library.hidden.length > 1 ? (
              <Button size="small" onClick={library.unhideAll}>
                Unhide all
              </Button>
            ) : undefined
          }
        >
          {library.hidden.length === 0 ? (
            <Typography variant="body2" sx={{ color: ink.textSecondary }}>
              Nothing is hidden. To hide a playlist or folder you don't use at
              the table, right-click it in the Library.
            </Typography>
          ) : (
            <Box role="list">
              {library.hidden.map((item) => (
                <HiddenRow key={`${item.type}-${item.id}`} item={item} />
              ))}
            </Box>
          )}
        </Section>
      </Box>
    </Page>
  );
}

function HiddenRow({ item }: { item: HiddenItem }) {
  const library = useSpotifyLibrary();
  const playlist = item.type === "playlist" ? library.playlistsById[item.id] : undefined;
  const folder = item.type === "folder" ? library.folders[item.id]?.folder : undefined;
  const kind = item.type === "folder" ? "Folder" : "Playlist";
  const detail =
    !playlist && !folder
      ? `${kind} · not in your library right now`
      : folder
        ? `${kind} · ${folderSummary(folder)}`
        : kind;
  return (
    <Box
      role="listitem"
      sx={{
        display: "grid",
        gridTemplateColumns: "36px minmax(0, 1fr) auto",
        alignItems: "center",
        columnGap: 1.5,
        minHeight: 52,
        px: 1,
        borderRadius: 1,
        "&:hover": { bgcolor: idleHover },
      }}
    >
      <Cover
        size={36}
        radius={0.5}
        folder={item.type === "folder"}
        src={playlist ? playlistImage(playlist, true) : undefined}
      />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 500 }}>
          {playlist?.name ?? folder?.name ?? item.name}
        </Typography>
        <Typography variant="body2" noWrap sx={{ color: ink.textMuted }}>
          {detail}
        </Typography>
      </Box>
      <Button size="small" variant="outlined" onClick={() => library.unhide(item)}>
        Unhide
      </Button>
    </Box>
  );
}

function FoldersSection() {
  const library = useSpotifyLibrary();
  const status = library.foldersStatus;

  const state = {
    off: { label: "Off", color: ink.textMuted },
    loading: { label: "Loading", color: lamp.start },
    on: { label: "On", color: lamp.go },
    mismatch: { label: "Wrong account", color: lamp.standby },
    error: { label: "Not loading", color: lamp.stop },
  }[status];

  let body: React.ReactNode;
  let actions: React.ReactNode;
  if (status === "error") {
    body = (
      <>
        Kenku FM couldn't load your playlist folders, so the Library shows
        playlists without them.{library.foldersError ? ` ${library.foldersError}` : ""}
      </>
    );
    actions = (
      <>
        <Button variant="contained" onClick={library.refresh}>
          Try again
        </Button>
        <Button variant="outlined" onClick={library.disableFolders}>
          Turn off folders
        </Button>
      </>
    );
  } else if (status === "mismatch") {
    body = (
      <>
        Folders are signed in to a different Spotify account than the one
        playing music. Sign in to folders with the same account
        {library.user?.display_name ? ` (${library.user.display_name})` : ""}.
      </>
    );
    actions = (
      <>
        <Button variant="contained" onClick={library.enableFolders}>
          Sign in again
        </Button>
        <Button variant="outlined" onClick={library.disableFolders}>
          Turn off folders
        </Button>
      </>
    );
  } else if (status === "off") {
    body = (
      <>
        Spotify doesn't share playlist folders with apps, so Kenku FM reads
        them by signing in through Spotify's own app login. That sign-in is
        only used to read your folders, and Spotify doesn't officially support
        it.
      </>
    );
    actions = (
      <Button variant="contained" onClick={library.enableFolders}>
        Show folders
      </Button>
    );
  } else {
    body = (
      <>
        The Library groups your playlists into the folders you made in
        Spotify.
      </>
    );
    actions = (
      <Button
        variant="outlined"
        onClick={library.disableFolders}
        disabled={status === "loading"}
      >
        Turn off folders
      </Button>
    );
  }

  return (
    <Section title="Playlist folders" action={<Status color={state.color}>{state.label}</Status>}>
      <Typography variant="body2" sx={{ color: ink.textSecondary, maxWidth: "62ch" }}>
        {body}
      </Typography>
      <Box sx={{ display: "flex", gap: 1, mt: 2, flexWrap: "wrap" }}>{actions}</Box>
    </Section>
  );
}
