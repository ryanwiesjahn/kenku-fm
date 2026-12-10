import React from "react";
import { useNavigate } from "react-router-dom";

import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { CardSkeleton, SpotifyPlaylistCard } from "./SpotifyCards";
import { useSpotifyLibrary } from "./SpotifyLibraryProvider";
import { useSpotify } from "./SpotifyProvider";

/** Recent Spotify playlists on the home page, topped up from the library */
export function SpotifyHomeSection({ limit }: { limit: number }) {
  const navigate = useNavigate();
  const { loggedIn, recentPlaylistIds } = useSpotify();
  const library = useSpotifyLibrary();

  if (loggedIn === false) {
    return (
      <Stack direction="row" alignItems="center" gap={2} flexWrap="wrap">
        <Typography color="text.secondary" sx={{ flex: "1 1 280px" }}>
          Connect Spotify to play your playlists through Kenku FM.
        </Typography>
        <Button variant="outlined" onClick={() => navigate("/spotify")}>
          Connect Spotify
        </Button>
      </Stack>
    );
  }

  if (loggedIn === undefined || library.status === "loading") {
    return (
      <Grid container spacing={2}>
        {Array.from({ length: limit }, (_, index) => (
          <Grid xs={6} sm={4} md={3} item key={index}>
            <CardSkeleton />
          </Grid>
        ))}
      </Grid>
    );
  }

  if (library.status === "error") {
    return (
      <Typography color="text.secondary">
        Couldn't load your Spotify playlists.{" "}
        <Button size="small" onClick={library.refresh}>
          Try again
        </Button>
      </Typography>
    );
  }

  const seen = new Set<string>();
  const playlists = [
    ...recentPlaylistIds.map((id) => library.playlistsById[id]),
    ...library.playlists,
  ]
    .filter((playlist) => {
      if (
        !playlist ||
        seen.has(playlist.id) ||
        !library.isPlaylistVisible(playlist.id)
      ) {
        return false;
      }
      seen.add(playlist.id);
      return true;
    })
    .slice(0, limit);

  if (playlists.length === 0) {
    return (
      <Typography color="text.secondary">
        Playlists you create or follow in Spotify show up here.
      </Typography>
    );
  }

  return (
    <Grid container spacing={2}>
      {playlists.map((playlist) => (
        <Grid xs={6} sm={4} md={3} item key={playlist.id}>
          <SpotifyPlaylistCard
            playlist={playlist}
            raised
            onOpen={() => navigate(`/spotify/playlist/${playlist.id}`)}
          />
        </Grid>
      ))}
    </Grid>
  );
}
