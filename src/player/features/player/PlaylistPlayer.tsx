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
import VolumeUp from "@mui/icons-material/VolumeUp";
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
      width: 20,
      height: 20,
    },
  },
  "& .MuiSlider-rail": {
    opacity: 0.28,
  },
});

const VolumeSlider = styled(Slider)({
  color: "#fff",
  "& .MuiSlider-track": {
    border: "none",
  },
  "& .MuiSlider-thumb": {
    width: 24,
    height: 24,
    backgroundColor: "#fff",
    "&:hover, &.Mui-focusVisible, &.Mui-active": {
      boxShadow: "0 4px 8px rgba(0,0,0,0.4)",
    },
  },
});

const TinyText = styled(Typography)({
  fontSize: "0.75rem",
  opacity: 0.38,
  fontWeight: 500,
  letterSpacing: 0.2,
});

type PlaylistPlayerProps = {
  controls: PlayerControls;
};

function Title() {
  const navigate = useNavigate();
  const nowPlaying = useNowPlaying();
  const large = useMediaQuery(`(min-width: ${minWidthForLargeContext}px)`);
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
    large &&
    nowPlaying.source === "spotify" &&
    (nowPlaying.hasTrack || Boolean(incoming));

  const cover = showArtwork && (
    <Box sx={{ position: "relative", flexShrink: 0 }}>
      <Cover src={artwork} size={44} radius={0.75} />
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
          <CircularProgress size={20} thickness={5} />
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
          textAlign: large ? undefined : "center",
          color: incoming ? "primary.main" : undefined,
          fontWeight: incoming ? 600 : undefined,
        }}
        noWrap
        gutterBottom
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
          justifyContent: large ? "flex-start" : "center",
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
        justifyContent: "center",
        width: large ? "30%" : "100%",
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
        mt: -1,
        flexGrow: 1,
      }}
    >
      <IconButton aria-label="shuffle" onClick={handleShuffle}>
        <Shuffle color={playbackShuffle ? "primary" : undefined} />
      </IconButton>
      <IconButton
        disabled={disabled}
        aria-label="previous"
        onClick={() => controls.previous()}
      >
        <Previous />
      </IconButton>
      <IconButton
        aria-label={playing ? "pause" : "play"}
        onClick={handlePlay}
        disabled={disabled}
      >
        {playing ? (
          <Pause sx={{ fontSize: "3rem" }} />
        ) : (
          <PlayArrow sx={{ fontSize: "3rem" }} />
        )}
      </IconButton>
      <IconButton
        disabled={disabled}
        aria-label="next"
        onClick={() => controls.next()}
      >
        <Next />
      </IconButton>
      <IconButton aria-label={`repeat ${playbackRepeat}`} onClick={handlRepeat}>
        {playbackRepeat === "off" ? (
          <RepeatIcon />
        ) : playbackRepeat === "playlist" ? (
          <RepeatIcon color="primary" />
        ) : (
          <RepeatOne color="primary" />
        )}
      </IconButton>
    </Box>
  );
}

function Volume() {
  const dispatch = useDispatch();
  const large = useMediaQuery(`(min-width: ${minWidthForLargeContext}px)`);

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
      spacing={2}
      direction="row"
      sx={{ mb: 1, px: 1, width: large ? "30%" : "100%" }}
      alignItems="center"
    >
      <IconButton aria-label={muted ? "unmute" : "mute"} onClick={handleMute}>
        {muted ? <VolumeOff /> : <VolumeDown />}
      </IconButton>
      <VolumeSlider
        aria-label="Volume"
        value={muted ? 0 : volume}
        step={0.01}
        min={0}
        max={1}
        onChange={handleVolumeChange}
      />
      {!large && (
        <Box px={2} height="24px">
          <VolumeUp sx={{ color: "rgba(255,255,255,0.4)" }} />
        </Box>
      )}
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
    <Box>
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
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mt: -2,
        }}
      >
        <TinyText>{formatDuration(time)}</TinyText>
        <TinyText>-{formatDuration(duration - time)}</TinyText>
      </Box>
    </Box>
  );
}

export function PlaylistPlayer({ controls }: PlaylistPlayerProps) {
  const large = useMediaQuery(`(min-width: ${minWidthForLargeContext}px)`);

  if (large) {
    return (
      <>
        <Stack direction="row">
          <Title />
          <Controls controls={controls} />
          <Volume />
        </Stack>
        <Time controls={controls} />
      </>
    );
  } else {
    return (
      <>
        <Title />
        <Time controls={controls} />
        <Controls controls={controls} />
        <Volume />
      </>
    );
  }
}
