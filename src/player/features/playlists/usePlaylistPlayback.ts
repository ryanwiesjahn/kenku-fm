import { useCallback, useEffect, useRef } from "react";
import { Howl } from "howler";

import { useDispatch, useSelector, useStore } from "react-redux";
import { RootState } from "../../app/store";
import {
  playPause,
  playTrack,
  setIncoming,
  updatePlayback,
  updateQueue,
  stopTrack,
} from "./playlistPlaybackSlice";
import { Track } from "./playlistsSlice";
import { GLIDE_STEP_MS, stepToward } from "./volumeGlide";

/** Why a track is being played, each can have fading toggled separately */
type PlayReason = "manual" | "natural";

export function usePlaylistPlayback(onError: (message: string) => void) {
  const trackRef = useRef<Howl | null>(null);
  const animationRef = useRef<number | null>(null);

  const playlists = useSelector((state: RootState) => state.playlists);
  const store = useStore<RootState>();
  const muted = useSelector((state: RootState) => state.playlistPlayback.muted);
  const repeat = useSelector(
    (state: RootState) => state.playlistPlayback.repeat
  );
  const shuffle = useSelector(
    (state: RootState) => state.playlistPlayback.shuffle
  );
  const queue = useSelector((state: RootState) => state.playlistPlayback.queue);
  const playbackTrack = useSelector(
    (state: RootState) => state.playlistPlayback.track
  );
  const dispatch = useDispatch();

  const play = useCallback(
    (track: Track, reason: PlayReason = "manual") => {
      let prevTrack = trackRef.current;
      function removePrevTrack() {
        if (prevTrack) {
          prevTrack.unload();
          prevTrack = undefined;
        }
      }
      function error(_id?: number, reason?: unknown) {
        console.error(
          `Unable to play track "${track.title}" (${track.url})`,
          reason,
        );
        trackRef.current = undefined;
        dispatch(stopTrack());
        removePrevTrack();
        onError(`Unable to play track: ${track.title}`);
      }

      // Show what's coming while it loads and the previous track fades out
      dispatch(setIncoming({ trackId: track.id }));

      try {
        const howl = new Howl({
          src: track.url,
          html5: true,
          mute: muted,
          volume: 0,
        });

        trackRef.current = howl;

        const transition = store.getState().playlistPlayback.transition;
        const { fadeDuration, crossfade } = transition;
        const fadeEnabled =
          reason === "natural"
            ? transition.fadeOnNaturalChange
            : transition.fadeOnManualChange;
        const fadeMs = fadeEnabled ? Math.max(0, fadeDuration * 1000) : 0;
        // Fading out only, so the new track starts at full volume
        const fadeInMs = transition.fadeInNewTrack ? fadeMs : 0;
        // With less than 100% crossfade the new track waits for part of the
        // previous track's fade out before it starts
        const startDelay = prevTrack
          ? fadeMs * (1 - Math.min(Math.max(crossfade, 0), 100) / 100)
          : 0;

        howl.once("load", () => {
          // Fade out previous track
          if (prevTrack) {
            if (fadeMs > 0 && prevTrack.playing()) {
              prevTrack.fade(prevTrack.volume(), 0, fadeMs);
              prevTrack.once("fade", removePrevTrack);
            } else {
              removePrevTrack();
            }
          }

          function start() {
            if (trackRef.current !== howl) {
              // Another track was selected while waiting to start
              howl.unload();
              return;
            }
            dispatch(
              playTrack({
                track,
                duration: Math.floor(howl.duration()),
              }),
            );
            // Fade in new track
            const targetVolume = store.getState().playlistPlayback.volume;
            if (fadeInMs > 0) {
              howl.fade(0, targetVolume, fadeInMs);
            } else {
              howl.volume(targetVolume);
            }
            // Update playback
            // Create playback animation
            if (animationRef.current !== null) {
              cancelAnimationFrame(animationRef.current);
            }
            let prevTime = performance.now();
            function animatePlayback(time: number) {
              animationRef.current = requestAnimationFrame(animatePlayback);
              // Limit update to 1 time per second
              const delta = time - prevTime;
              if (howl.playing() && delta > 1000) {
                dispatch(updatePlayback(Math.floor(howl.seek())));
                prevTime = time;
              }
            }
            animationRef.current = requestAnimationFrame(animatePlayback);
          }

          if (startDelay > 0) {
            setTimeout(start, startDelay);
          } else {
            start();
          }
        });

        howl.on("loaderror", error);

        howl.on("playerror", error);

        const sound = (howl as any)._sounds[0];
        if (!sound) {
          error();
        }
      } catch (e) {
        error(undefined, e);
      }
    },
    [onError, muted, store]
  );

  const seek = useCallback((to: number) => {
    dispatch(updatePlayback(to));
    trackRef.current?.seek(to);
  }, []);

  const stop = useCallback(() => {
    dispatch(setIncoming(undefined));
    dispatch(playPause(false));
    dispatch(updatePlayback(0));
    trackRef.current?.stop();
  }, []);

  const next = useCallback(() => {
    if (!trackRef.current) {
      return;
    }
    if (!queue) {
      stop();
    } else if (repeat === "track") {
      seek(0);
    } else {
      let index = queue.current + 1;

      if (index >= queue.tracks.length) {
        // Repeat off just stop the playback
        if (repeat === "off") {
          stop();
          return;
        }
        index = 0;
      }

      let id: string;
      if (shuffle) {
        id = queue.tracks[queue.shuffled[index]];
      } else {
        id = queue.tracks[index];
      }
      if (id) {
        if (id === playbackTrack?.id) {
          // Playing the same track just restart it
          seek(0);
        } else {
          // Play the previous track
          const previousTrack = playlists.tracks[id];
          if (previousTrack) {
            play(previousTrack);
            dispatch(updateQueue(index));
          }
        }
      }
    }
  }, [repeat, queue, shuffle, playbackTrack, playlists, seek, play, stop]);

  const previous = useCallback(() => {
    if (!trackRef.current) {
      return;
    }
    if (!queue) {
      stop();
    } else if (repeat === "track") {
      seek(0);
    } else {
      let index = queue.current;
      // Only go to previous if at the start of the track
      if (trackRef.current.seek() < 5) {
        index -= 1;
      }
      if (index < 0) {
        // Start of playlist with repeat off just stop the track
        if (repeat === "off") {
          stop();
          return;
        }
        index = queue.tracks.length - 1;
      }
      let id: string;
      if (shuffle) {
        id = queue.tracks[queue.shuffled[index]];
      } else {
        id = queue.tracks[index];
      }
      if (id) {
        if (id === playbackTrack?.id) {
          // Playing the same track just restart it
          seek(0);
        } else {
          // Play the next track
          const nextTrack = playlists.tracks[id];
          if (nextTrack) {
            play(nextTrack);
            dispatch(updateQueue(index));
          }
        }
      }
    }
  }, [repeat, queue, shuffle, playbackTrack, playlists, seek, play, stop]);

  // Tracks that already moved on to the next track before they ended
  const advancedTracksRef = useRef(new WeakSet<Howl>());

  useEffect(() => {
    const track = trackRef.current;

    // Find the next track to play once this one finishes
    function getNext(): { index: number; track: Track } | null {
      if (!queue || repeat === "track") {
        return null;
      }
      let index = queue.current + 1;
      if (index >= queue.tracks.length) {
        if (repeat === "off") {
          return null;
        }
        index = 0;
      }
      const id = shuffle
        ? queue.tracks[queue.shuffled[index]]
        : queue.tracks[index];
      if (!id || id === playbackTrack?.id) {
        return null;
      }
      const nextTrack = playlists.tracks[id];
      return nextTrack ? { index, track: nextTrack } : null;
    }

    function advance(next: { index: number; track: Track }) {
      if (track) {
        advancedTracksRef.current.add(track);
      }
      play(next.track, "natural");
      dispatch(updateQueue(next.index));
    }

    // Move to next song or repeat this song on track end
    function handleEnd() {
      if (track && advancedTracksRef.current.has(track)) {
        return;
      }
      if (!queue) {
        stop();
        return;
      }
      const next = getNext();
      if (next) {
        advance(next);
      } else if (
        repeat === "track" ||
        (repeat === "playlist" && queue.tracks.length > 0)
      ) {
        // Repeating a single track or a playlist with only this track left
        seek(0);
        track?.play();
      } else {
        stop();
      }
    }
    track?.on("end", handleEnd);

    // Start the next track early so its fade in overlaps the end of this one
    const interval = setInterval(() => {
      if (!track || !track.playing() || trackRef.current !== track) {
        return;
      }
      if (advancedTracksRef.current.has(track)) {
        return;
      }
      const { fadeDuration, crossfade, fadeOnNaturalChange } =
        store.getState().playlistPlayback.transition;
      if (!fadeOnNaturalChange || fadeDuration <= 0 || crossfade <= 0) {
        return;
      }
      const duration = track.duration();
      // Skip very short tracks so they aren't faded for most of their length
      if (duration < fadeDuration * 2) {
        return;
      }
      const remaining = duration - (track.seek() as number);
      if (remaining <= fadeDuration) {
        const next = getNext();
        if (next) {
          advance(next);
        }
      }
    }, 100);

    return () => {
      track?.off("end", handleEnd);
      clearInterval(interval);
    };
  }, [repeat, queue, shuffle, playbackTrack, playlists, play, seek, stop]);

  // Tracks that have started playing, before this play() handles the fade in
  const startedTracksRef = useRef(new WeakSet<Howl>());
  // Tracks that are fading out before pausing
  const pausingTracksRef = useRef(new WeakSet<Howl>());
  // Incremented on every pause/resume so a stale fade out doesn't pause
  const pauseTokenRef = useRef(0);

  const pauseResume = useCallback(
    (resume: boolean) => {
      const howl = trackRef.current;
      if (!howl) {
        return;
      }
      const token = ++pauseTokenRef.current;
      const { fadeDuration, fadeOnPause } =
        store.getState().playlistPlayback.transition;
      const fadeMs = fadeOnPause ? Math.max(0, fadeDuration * 1000) : 0;
      const targetVolume = store.getState().playlistPlayback.volume;

      if (resume) {
        if (pausingTracksRef.current.has(howl)) {
          // Resumed while fading out, fade back in from where it is
          pausingTracksRef.current.delete(howl);
          if (fadeMs > 0) {
            howl.fade(howl.volume(), targetVolume, fadeMs);
          } else {
            howl.volume(targetVolume);
          }
          return;
        }
        if (howl.playing()) {
          return;
        }
        if (!startedTracksRef.current.has(howl)) {
          // First play of a new track, play() already set up its fade in
          startedTracksRef.current.add(howl);
          howl.play();
          return;
        }
        if (fadeMs > 0) {
          howl.volume(0);
          howl.play();
          howl.fade(0, targetVolume, fadeMs);
        } else {
          howl.volume(targetVolume);
          howl.play();
        }
      } else {
        if (!howl.playing()) {
          return;
        }
        if (fadeMs > 0) {
          pausingTracksRef.current.add(howl);
          howl.fade(howl.volume(), 0, fadeMs);
          howl.once("fade", () => {
            if (pauseTokenRef.current === token) {
              pausingTracksRef.current.delete(howl);
              howl.pause();
            }
          });
        } else {
          howl.pause();
        }
      }
    },
    [store],
  );

  const mute = useCallback((muted: boolean) => {
    if (trackRef.current) {
      trackRef.current.mute(muted);
    }
  }, []);

  // The volume a glide is heading to, and its timer while one runs
  const glideTargetRef = useRef(0);
  const glideTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopGlide = useCallback(() => {
    if (glideTimerRef.current !== null) {
      clearInterval(glideTimerRef.current);
      glideTimerRef.current = null;
    }
  }, []);

  useEffect(() => stopGlide, [stopGlide]);

  const volume = useCallback(
    (volume: number) => {
      glideTargetRef.current = volume;
      const howl = trackRef.current;
      if (!howl) {
        return;
      }
      // A track fading out to pause keeps fading, resuming fades to the new
      // volume. A paused track has nothing to glide.
      if (pausingTracksRef.current.has(howl)) {
        stopGlide();
        return;
      }
      if (!howl.playing()) {
        stopGlide();
        howl.volume(volume);
        return;
      }
      // A glide already running just heads for the new target, so dragging
      // keeps the same speed as a click
      if (glideTimerRef.current !== null) {
        return;
      }
      let last = performance.now();
      glideTimerRef.current = setInterval(() => {
        // A new track or a pause fade takes over the volume
        if (
          trackRef.current !== howl ||
          pausingTracksRef.current.has(howl) ||
          !howl.playing()
        ) {
          stopGlide();
          return;
        }
        const now = performance.now();
        const target = glideTargetRef.current;
        const next = stepToward(howl.volume() as number, target, now - last);
        last = now;
        howl.volume(next);
        if (next === target) {
          stopGlide();
        }
      }, GLIDE_STEP_MS);
    },
    [stopGlide],
  );

  return {
    seek,
    play,
    next,
    previous,
    stop,
    pauseResume,
    mute,
    volume,
  };
}
