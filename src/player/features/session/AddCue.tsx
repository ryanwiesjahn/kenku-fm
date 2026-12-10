import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { v4 as uuid } from "uuid";

import Add from "@mui/icons-material/AddRounded";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ink } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { playlistImage, playlistTrackCount } from "../spotify/spotifyApi";
import { useSpotifyLibrary } from "../spotify/SpotifyLibraryProvider";
import { Cover } from "../spotify/SpotifyCommon";
import { addCue, CueSource } from "./sessionsSlice";

type Option = {
  key: string;
  group: string;
  title: string;
  detail: string;
  image?: string;
  source: CueSource;
};

/** Every playlist that can be cued: Kenku's own, then visible Spotify ones */
export function useCueOptions(): Option[] {
  const library = useSpotifyLibrary();
  const playlists = useSelector((state: RootState) => state.playlists.playlists);
  return useMemo(() => {
    const local: Option[] = playlists.allIds
      .map((id) => playlists.byId[id])
      .filter(Boolean)
      .map((playlist) => ({
        key: `playlist:${playlist.id}`,
        group: "Kenku playlists",
        title: playlist.title,
        detail: `${playlist.tracks.length} tracks`,
        source: { type: "playlist", playlistId: playlist.id },
      }));
    const spotify: Option[] = library.playlists
      .filter((playlist) => library.isPlaylistVisible(playlist.id))
      .map((playlist) => {
        const total = playlistTrackCount(playlist);
        const image = playlistImage(playlist, true);
        return {
          key: `spotify:${playlist.id}`,
          group: "Spotify",
          title: playlist.name,
          detail: total === undefined ? "Spotify" : `${total} songs`,
          image,
          source: {
            type: "spotify",
            playlistId: playlist.id,
            uri: playlist.uri,
            name: playlist.name,
            image,
          },
        };
      });
    return [...local, ...spotify];
  }, [playlists, library.playlists, library.isPlaylistVisible]);
}

/** Search the library and append the pick to the setlist */
export function AddCue({ setlistId, nextNumber }: { setlistId: string; nextNumber: string }) {
  const dispatch = useDispatch();
  const options = useCueOptions();
  const [input, setInput] = useState("");

  return (
    <Autocomplete<Option>
      options={options}
      groupBy={(option) => option.group}
      getOptionLabel={(option) => option.title}
      isOptionEqualToValue={(a, b) => a.key === b.key}
      value={null}
      inputValue={input}
      onInputChange={(_, value, reason) => {
        if (reason !== "reset") setInput(value);
      }}
      blurOnSelect
      clearOnBlur
      onChange={(_, option) => {
        if (!option) return;
        dispatch(addCue({ setlistId, cue: { id: uuid(), source: option.source } }));
        setInput("");
      }}
      noOptionsText="No playlist matches. Add one in Playlists or Spotify."
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={option.key} {...props} sx={{ display: "flex", gap: 1.5 }}>
          <Cover src={option.image} size={32} radius={0.5} />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap>{option.title}</Typography>
            <Typography variant="body2" sx={{ color: ink.textSecondary }}>
              {option.detail}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={`Add ${nextNumber}: search your playlists`}
          size="small"
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <InputAdornment position="start">
                <Add sx={{ color: ink.textMuted }} />
              </InputAdornment>
            ),
          }}
        />
      )}
    />
  );
}
