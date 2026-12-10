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
import CircularProgress from "@mui/material/CircularProgress";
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
import { enterSx } from "./incoming";

const minWidthForLargeContext = 650;

const TimeSlider = styled(Slider)({
  color: "#fff",
  height: 4,
  padding: "8px 0",
  "& .MuiSlider-thumb": {
    width: 8,
    height: 8,
    "&:before": {
      boxShadow: "0 2px 12px 0 rgba(0,0,0,0.4)",
    },
    "&:hover, &.Mui-focusVisible": {
      boxShadow: "0px 0px 0px 8px rgb(255 255 255 / 16%)",
    },
    "&.Mui-active": {
      width: 14,
      height: 14,
    },
  },
  "& .MuiSlider-rail": {
    opacity: 0.28,
  },
});

const VolumeSlider = styled(Slider)({
  color: "#fff",
  height: 4,
  padding: "8px 0",
  "& .MuiSlider-track": {
    border: "none",
  },
  "& .MuiSlider-thumb": {
    width: 12,
    height: 12,
    backgroundColor: "#fff",
    "&:hover, &.Mui-focusVisible, &.Mui-active": {
      boxShadow: "0 4px 8px rgba(0,0,0,0.4)",
    },
  },
});

const TinyText = styled(Typography)({
  fontSize: "0.7rem",
  opacity: 0.38,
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
  const title = incoming ? incoming.title : nowPlaying.title ?? "";
  const subtitle = incoming
    ? ["Starting", incoming.subtitle].filter(Boolean).join(" · ")
    : nowPlaying.hasTrack
      ? nowPlaying.subtitle ?? ""
      : "";
  const artwork = incoming ? incoming.artwork : nowPlaying.artwork;
  const showArtwork =
    nowPlaying.source === "spotify" &&
    (nowPlaying.hasTrack || Boolean(incoming));

  const cover = showArtwork && (
    <Box sx={{ position: "relative", flexShrink: 0 }}>
      <Cover src={artwork} size={40} radius={0.75} />
      {incoming && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            borderRadius: 0.75,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "rgba(30, 34, 49, 0.55)",
          }}
        >
          <CircularProgress size={18} thickness={5} />
        </Box>
      )}
    </Box>
  );

  const text = (
    // Keyed so each new title slides in
    <Box
      key={`${incoming ? "incoming" : "current"}-${title}`}
      sx={{ minWidth: 0, flexGrow: 1, ...enterSx }}
    >
      <Typography
        variant="body2"
        sx={{
          width: "100%",
          color: incoming ? "primary.main" : undefined,
          fontWeight: incoming ? 600 : undefined,
        }}
        noWrap
      >
        {title}
      </Typography>
      <Typography
        variant="caption"
        color="rgba(255, 255, 255, 0.8)"
        component="div"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          minWidth: 0,
        }}
      >
        {incoming && !showArtwork && (
          <CircularProgress size={10} thickness={6} sx={{ flexShrink: 0 }} />
        )}
        <Box
          component="span"
          sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {subtitle}
        </Box>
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
            "&:hover": { bgcolor: "rgba(255, 255, 255, 0.06)" },
          }}
        >
          {cover}
          {text}
        </ButtonBase>
      ) : (
        <Stack direction="row" alignItems="center" gap={1.5} sx={{ width: "100%", minWidth: 0 }}>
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
          bgcolor: "#fff",
          color: "rgb(30, 34, 49)",
          "&:hover": { bgcolor: "rgba(255, 255, 255, 0.85)" },
          "&.Mui-disabled": {
            bgcolor: "rgba(255, 255, 255, 0.12)",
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
        {muted ? <VolumeOff fontSize="small" /> : <VolumeDown fontSize="small" />}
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

  const center = (
    <Stack sx={{ minWidth: 0 }}>
      <Controls controls={controls} />
      <Time controls={controls} />
    </Stack>
  );

  if (large) {
    // Song on the left, controls and progress centered, volume on the right
    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) min(560px, 46%) minmax(0, 1fr)",
          alignItems: "center",
          columnGap: 3,
        }}
      >
        <Title />
        {center}
        <Volume />
      </Box>
    );
  } else {
    return (
      <Stack gap={0.5}>
        {center}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            alignItems: "center",
            columnGap: 2,
          }}
        >
          <Title />
          <Volume />
        </Box>
      </Stack>
    );
  }
}
