import React, { useState } from "react";
import { Route, Routes } from "react-router-dom";

import Check from "@mui/icons-material/CheckRounded";
import CopyIcon from "@mui/icons-material/ContentCopyRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { ink } from "../../../renderer/app/tokens";
import { Page, PageHeader } from "../../common/page";
import { SpotifyAccount } from "./SpotifyAccount";
import { SpotifyPlaylistPage } from "./SpotifyPlaylistPage";
import { useSpotify } from "./SpotifyProvider";

export function Spotify({ onError }: { onError: (message: string) => void }) {
  const { loggedIn } = useSpotify();

  if (loggedIn === undefined) {
    return (
      <Page>
        <PageHeader title="Spotify" />
        <CircularProgress size={24} sx={{ display: "block", mt: 6 }} />
      </Page>
    );
  }

  if (!loggedIn) {
    return <SpotifyLogin onError={onError} />;
  }

  return (
    <Routes>
      <Route index element={<SpotifyAccount />} />
      <Route path="playlist/:playlistId" element={<SpotifyPlaylistPage />} />
    </Routes>
  );
}

function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Stack
      direction="row"
      alignItems="center"
      sx={{
        mt: 1,
        pl: 1.5,
        borderRadius: 1,
        border: `1px solid ${ink.rule}`,
        bgcolor: ink.panel,
        fontFamily: "monospace",
        fontSize: "0.875rem",
      }}
    >
      <Box sx={{ flexGrow: 1, overflowX: "auto", whiteSpace: "nowrap", py: 1 }}>
        {value}
      </Box>
      <Tooltip title={copied ? "Copied" : "Copy"}>
        <IconButton
          aria-label="Copy redirect URI"
          onClick={() => {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check fontSize="small" /> : <CopyIcon fontSize="small" />}
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

function Step({
  number,
  children,
}: {
  number: number;
  children: React.ReactNode;
}) {
  return (
    <Stack direction="row" gap={2} component="li">
      <Box
        aria-hidden
        sx={{
          width: 28,
          height: 28,
          flexShrink: 0,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `1px solid ${ink.ruleStrong}`,
          color: ink.textSecondary,
          fontWeight: 600,
          fontSize: "0.875rem",
        }}
      >
        {number}
      </Box>
      <Box sx={{ minWidth: 0, flexGrow: 1, pt: 0.25 }}>{children}</Box>
    </Stack>
  );
}

function SpotifyLogin({ onError }: { onError: (message: string) => void }) {
  const { login } = useSpotify();
  const [clientId, setClientId] = useState(() =>
    window.player.spotifyGetClientId()
  );
  const [loading, setLoading] = useState(false);
  const redirectUri = window.player.spotifyGetRedirectUri();

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId.trim()) return;
    setLoading(true);
    try {
      await login(clientId.trim());
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Page>
      <PageHeader title="Spotify" />
      <Box sx={{ maxWidth: 640, pt: 3 }}>
        <Typography component="h2" sx={{ fontWeight: 600, fontSize: "1.25rem" }}>
          Play your Spotify playlists in Kenku FM
        </Typography>
        <Typography sx={{ color: ink.textSecondary, mt: 1, mb: 3 }}>
          Spotify plays through Kenku FM like any other audio, so your table
          hears it too. Playback needs Spotify Premium.
        </Typography>
        <Stack component="ol" gap={2.5} sx={{ p: 0, m: 0, listStyle: "none" }}>
          <Step number={1}>
            <Typography>
              Create an app on the{" "}
              <Link
                href="https://developer.spotify.com/dashboard"
                target="_blank"
                rel="noreferrer"
              >
                Spotify Developer Dashboard
              </Link>{" "}
              with the Web API and Web Playback SDK enabled.
            </Typography>
          </Step>
          <Step number={2}>
            <Typography>Add this redirect URI to the app:</Typography>
            <CopyField value={redirectUri} />
          </Step>
          <Step number={3}>
            <Typography>Paste the app's Client ID and log in.</Typography>
            <Stack
              component="form"
              direction="row"
              gap={1.5}
              sx={{ mt: 1.5 }}
              onSubmit={handleLogin}
            >
              <TextField
                label="Client ID"
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                size="small"
                fullWidth
                autoComplete="off"
                spellCheck={false}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={!clientId.trim() || loading}
                sx={{ flexShrink: 0 }}
              >
                {loading ? "Waiting for Spotify…" : "Log in"}
              </Button>
            </Stack>
          </Step>
        </Stack>
      </Box>
    </Page>
  );
}
