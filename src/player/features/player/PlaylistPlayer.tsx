import React, { useState } from "react";

import styled from "@mui/material/styles/styled";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Slider from "@mui/material/Slider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Pause from "@mui/icons-material/PauseRounded";
import PlayArrow from "@mui/icons-material/PlayArrowRounded";
import VolumeDown from "@mui/icons-material/VolumeDownRounded";
import VolumeOff from "@mui/icons-material/VolumeOffRounded";
import RepeatIcon from "@mui/icons-material/RepeatRounded";
import RepeatOne from "@mui/icons-material/RepeatOneRounded";
import Shuffle from "@mui/icons-material/ShuffleRounded";
import Next from "@mui/icons-material/SkipNextRounded";
import Previous from "@mui/icons-material/SkipPreviousRounded";
import useMediaQuery from "@mui/material/useMediaQuery";

import ButtonBase from "@mui/material/ButtonBase";
import { useNavigate } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../app/store";
import {
  adjustVolume,
  mute,
  shuffle,
  repeat,
} from "../playlists/playlistPlaybackSlice";
import { Cover } from "../spotify/SpotifyCommon";
import { PlayerControls, useNowPlaying, useTicker } from "./playerControls";
import { enterSx, incomingRingSx } from "./incoming";
import { BackButton } from "./BackButton";
import { Lamp } from "../library/Lamp";
import { useCurrentSource } from "../library/PlayProvider";
import { easeOut, ink, lamp, runningLight } from "../../../renderer/app/tokens";

const minWidthForLargeContext = 650;
/** Below this the volume is dropped and Back shows only its title */
const minWidthForFullBar = 900;

const thumbFocus = {
  boxShadow: "none",
  outline: `2px solid ${runningLight}`,
  outlineOffset: 2,
};

const TimeSlider = styled(Slider)({
  color: lamp.go,
  height: 4,
  padding: "8px 0",
  "& .MuiSlider-track": {
    border: "none",
  },
  "& .MuiSlider-thumb": {
    width: 10,
    height: 10,
    backgroundColor: lamp.go,
    transition: `width 150ms ${easeOut}, height 150ms ${easeOut}`,
    "&:before": { boxShadow: "none" },
    "&:hover": { boxShadow: "none" },
    "&.Mui-focusVisible": thumbFocus,
    "&.Mui-active": { width: 14, height: 14, boxShadow: "none" },
  },
  "& .MuiSlider-rail": {
    opacity: 1,
    backgroundColor: lamp.off,
  },
  "&.Mui-disabled": { color: lamp.off },
});

const VolumeSlider = styled(Slider)({
  color: ink.text,
  height: 4,
  padding: "8px 0",
  "& .MuiSlider-track": {
    border: "none",
  },
  "& .MuiSlider-rail": {
    opacity: 1,
    backgroundColor: lamp.off,
  },
  "& .MuiSlider-thumb": {
    width: 12,
    height: 12,
    backgroundColor: ink.text,
    "&:before": { boxShadow: "none" },
    "&:hover, &.Mui-active": { boxShadow: "none" },
    "&.Mui-focusVisible": thumbFocus,
  },
});

const TinyText = styled(Typography)({
  fontSize: "0.75rem",
  color: ink.textSecondary,
  fontWeight: 500,
  letterSpacing: 0.2,
  minWidth: 36,
  fontVariantNumeric: "tabular-nums",
});

type PlaylistPlayerProps = {
  controls: PlayerControls;
};

function Title() {
  const navigate = useNavigate();
  const nowPlaying = useNowPlaying();
  // While switching, show what's coming rather than what's fading out
  const incoming = nowPlaying.incoming;
  const title = incoming ? incoming.title : (nowPlaying.title ?? "");
  const subtitle = incoming
    ? ["Starting", incoming.subtitle].filter(Boolean).join(" · ")
    : nowPlaying.hasTrack
      ? (nowPlaying.subtitle ?? "")
      : "";
  const artwork = incoming ? incoming.artwork : nowPlaying.artwork;

  // The playlist that's on, with its lamp, so it reads the same as the library
  const current = useCurrentSource();
  const playlistName = useSelector((state: RootState) => {
    const source = current.source;
    if (!source) return undefined;
    if (source.type === "spotify") return source.name || undefined;
    return state.playlists.playlists.byId[source.playlistId]?.title;
  });
  const showPlaylist =
    !incoming && nowPlaying.hasTrack && Boolean(playlistName);
  // A local track's subtitle is already its playlist
  const detail = nowPlaying.source === "spotify" ? subtitle : "";
  const showArtwork =
    nowPlaying.source === "spotify" &&
    (nowPlaying.hasTrack || Boolean(incoming));

  const empty = !incoming && !nowPlaying.hasTrack;

  const cover = showArtwork && (
    <Cover
      src={artwork}
      size={48}
      radius={1}
      sx={incoming ? incomingRingSx : undefined}
    />
  );

  const text = empty ? (
    <Typography variant="body2" sx={{ color: ink.textSecondary }} noWrap>
      Nothing playing. Click a playlist to start it.
    </Typography>
  ) : (
    // Keyed so each new title slides in
    <Box
      key={`${incoming ? "incoming" : "current"}-${title}`}
      sx={{ minWidth: 0, flexGrow: 1, ...enterSx }}
    >
      <Typography
        variant="body2"
        sx={{
          width: "100%",
          fontWeight: 600,
          color: incoming ? lamp.start : ink.text,
          transition: `color 150ms ${easeOut}`,
        }}
        noWrap
      >
        {title}
      </Typography>
      <Typography
        variant="caption"
        component="div"
        noWrap
        sx={{ color: ink.textSecondary, minWidth: 0 }}
      >
        {showPlaylist ? (
          <Box
            component="span"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              maxWidth: "100%",
            }}
          >
            <Lamp state={nowPlaying.playing ? "live" : "paused"} size={8} />
            <Box
              component="span"
              sx={{
                fontWeight: 600,
                color: ink.text,
                flexShrink: 0,
                maxWidth: "60%",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {playlistName}
            </Box>
            {detail && (
              <Box
                component="span"
                sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
              >
                · {detail}
              </Box>
            )}
          </Box>
        ) : (
          subtitle
        )}
      </Typography>
    </Box>
  );

  return (
    <Box
      aria-live="polite"
      sx={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      {nowPlaying.link && !incoming ? (
        <ButtonBase
          onClick={() => navigate(nowPlaying.link)}
          aria-label={`${title}, open the playlist that's playing`}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            width: "100%",
            minWidth: 0,
            textAlign: "left",
            borderRadius: 1,
            p: 0.5,
            m: -0.5,
            transition: `background-color 150ms ${easeOut}`,
            "&:hover": { bgcolor: ink.raised },
          }}
        >
          {cover}
          {text}
        </ButtonBase>
      ) : (
        <Stack
          direction="row"
          alignItems="center"
          gap={1.5}
          sx={{ width: "100%", minWidth: 0 }}
        >
          {cover}
          {text}
        </Stack>
      )}
    </Box>
  );
}

function Controls({ controls }: PlaylistPlayerProps) {
  const dispatch = useDispatch();
  const nowPlaying = useNowPlaying();
  const playbackShuffle = useSelector(
    (state: RootState) => state.playlistPlayback.shuffle,
  );
  const disabled = !nowPlaying.hasTrack;
  const playing = nowPlaying.playing;
  const playbackRepeat = useSelector(
    (state: RootState) => state.playlistPlayback.repeat,
  );

  function handlePlay() {
    controls.setPlaying(!playing);
  }

  function handlRepeat() {
    switch (playbackRepeat) {
      case "off":
        dispatch(repeat("playlist"));
        break;
      case "playlist":
        dispatch(repeat("track"));
        break;
      case "track":
        dispatch(repeat("off"));
        break;
    }
  }

  function handleShuffle() {
    const newShuffle = !playbackShuffle;
    dispatch(shuffle(newShuffle));
  }

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
      }}
    >
      <IconButton size="small" aria-label="shuffle" onClick={handleShuffle}>
        <Shuffle
          fontSize="small"
          color={playbackShuffle ? "primary" : undefined}
        />
      </IconButton>
      <IconButton
        size="small"
        disabled={disabled}
        aria-label="previous"
        onClick={() => controls.previous()}
      >
        <Previous />
      </IconButton>
      <IconButton
        size="small"
        aria-label={playing ? "pause" : "play"}
        onClick={handlePlay}
        disabled={disabled}
        sx={{
          width: 40,
          height: 40,
          bgcolor: ink.text,
          color: ink.ground,
          transition: `background-color 150ms ${easeOut}`,
          "&:hover": { bgcolor: "#fff" },
          "&.Mui-disabled": {
            bgcolor: ink.raisedHigh,
            color: ink.textMuted,
          },
        }}
      >
        {playing ? <Pause /> : <PlayArrow />}
      </IconButton>
      <IconButton
        size="small"
        disabled={disabled}
        aria-label="next"
        onClick={() => controls.next()}
      >
        <Next />
      </IconButton>
      <IconButton
        size="small"
        aria-label={`repeat ${playbackRepeat}`}
        onClick={handlRepeat}
      >
        {playbackRepeat === "off" ? (
          <RepeatIcon fontSize="small" />
        ) : playbackRepeat === "playlist" ? (
          <RepeatIcon fontSize="small" color="primary" />
        ) : (
          <RepeatOne fontSize="small" color="primary" />
        )}
      </IconButton>
    </Box>
  );
}

function Volume() {
  const dispatch = useDispatch();

  const muted = useSelector((state: RootState) => state.playlistPlayback.muted);
  const volume = useSelector(
    (state: RootState) => state.playlistPlayback.volume,
  );

  function handleVolumeChange(_: Event, value: number | number[]) {
    dispatch(adjustVolume(value as number));
    // TODO: handle value isArray
    if (muted) {
      if (!Array.isArray(value) && value > 0) {
        dispatch(mute(false));
      }
    }
  }

  function handleMute() {
    dispatch(mute(!muted));
  }

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="flex-end"
      gap={1}
      sx={{ minWidth: 0 }}
    >
      <IconButton
        size="small"
        aria-label={muted ? "unmute" : "mute"}
        onClick={handleMute}
      >
        {muted ? (
          <VolumeOff fontSize="small" />
        ) : (
          <VolumeDown fontSize="small" />
        )}
      </IconButton>
      <VolumeSlider
        aria-label="Volume"
        value={muted ? 0 : volume}
        step={0.01}
        min={0}
        max={1}
        onChange={handleVolumeChange}
        sx={{ width: 112, flexShrink: 1, mr: 1 }}
      />
    </Stack>
  );
}

function Time({ controls }: PlaylistPlayerProps) {
  const nowPlaying = useNowPlaying();
  // Spotify's position isn't in the store, so tick it here
  useTicker(nowPlaying.source === "spotify" && nowPlaying.playing);

  function formatDuration(value: number) {
    const minute = Math.floor(value / 60);
    const secondLeft = value - minute * 60;
    return `${minute}:${secondLeft < 10 ? `0${secondLeft}` : secondLeft}`;
  }

  // Override the time slider when changing the value
  const [timeOverride, setTimeOverride] = useState<number | null>(null);
  // Commit the time value when letting go of the slider
  function handleTimeChange(_: Event, value: number | number[]) {
    setTimeOverride(null);
    controls.seek(value as number);
  }

  const duration = nowPlaying.duration;
  const time = Math.min(
    timeOverride === null ? nowPlaying.getProgress() : timeOverride,
    duration,
  );

  return (
    <Stack direction="row" alignItems="center" gap={1.5}>
      <TinyText sx={{ textAlign: "right" }}>{formatDuration(time)}</TinyText>
      <TimeSlider
        aria-label="time-indicator"
        size="small"
        value={time}
        min={0}
        step={1}
        max={duration}
        disabled={!nowPlaying.hasTrack}
        onChange={(_, value) => setTimeOverride(value as number)}
        onChangeCommitted={handleTimeChange}
      />
      <TinyText>-{formatDuration(duration - time)}</TinyText>
    </Stack>
  );
}

export function PlaylistPlayer({ controls }: PlaylistPlayerProps) {
  const large = useMediaQuery(`(min-width: ${minWidthForLargeContext}px)`);
  const full = useMediaQuery(`(min-width: ${minWidthForFullBar}px)`);

  const now = (
    <Stack sx={{ minWidth: 0 }} gap={0.5}>
      <Title />
      <Time controls={controls} />
    </Stack>
  );

  if (large) {
    // Song with its seek bar, transport, Back, then volume
    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: full
            ? "minmax(0, 1fr) auto auto 200px"
            : "minmax(0, 1fr) auto auto",
          alignItems: "center",
          columnGap: 3,
        }}
      >
        {now}
        <Controls controls={controls} />
        <BackButton showCaption={full} />
        {full && <Volume />}
      </Box>
    );
  } else {
    return (
      <Stack gap={1}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            alignItems: "center",
            columnGap: 2,
          }}
        >
          <Controls controls={controls} />
          <BackButton showCaption={false} />
        </Box>
        {now}
      </Stack>
    );
  }
}
