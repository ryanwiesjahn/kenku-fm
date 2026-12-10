import React, { useEffect } from "react";

import { Track } from "./playlistsSlice";

import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../app/store";
import { PlayerControls, useNowPlaying } from "../player/playerControls";
import { useSpotify } from "../spotify/SpotifyProvider";
import {
  repeat,
  mute,
  adjustVolume,
  shuffle,
  startQueue,
} from "./playlistPlaybackSlice";

type PlaylistRemoteProps = {
  onPlay: (track: Track) => void;
  /** Act on Kenku or Spotify, whichever is in the player bar */
  controls: PlayerControls;
};

export function PlaylistRemote({ onPlay, controls }: PlaylistRemoteProps) {
  const nowPlaying = useNowPlaying();
  const spotify = useSpotify();
  const playlists = useSelector((state: RootState) => state.playlists);
  const playback = useSelector((state: RootState) => state.playlistPlayback);
  const playbackShuffle = useSelector(
    (state: RootState) => state.playlistPlayback.shuffle
  );
  const dispatch = useDispatch();

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAY", (args) => {
      const id = args[0];
      if (id in playlists.tracks) {
        const track = playlists.tracks[id];
        // Find playlist assosiated with this track and start a queue
        for (let playlist of Object.values(playlists.playlists.byId)) {
          const tracks = [...playlist.tracks];
          if (tracks.includes(track.id)) {
            dispatch(
              startQueue({ tracks, trackId: track.id, playlistId: playlist.id })
            );
            break;
          }
        }
        onPlay(track);
      } else if (id in playlists.playlists.byId) {
        const playlist = playlists.playlists.byId[id];
        const tracks = [...playlist.tracks];
        const trackIndex = playbackShuffle
          ? Math.floor(Math.random() * tracks.length)
          : 0;
        const trackId = tracks[trackIndex];
        const track = playlists.tracks[trackId];
        if (track) {
          onPlay(track);
          dispatch(startQueue({ tracks, trackId, playlistId: playlist.id }));
        }
      }
    });

    return () => {
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAY");
    };
  }, [onPlay, playlists, playbackShuffle]);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_REQUEST", () => {
      if (nowPlaying.source === "spotify") {
        const spotifyTrack = spotify.playback?.track_window.current_track;
        window.player.playlistPlaybackReply({
          playing: nowPlaying.playing,
          volume: playback.volume,
          muted: playback.muted,
          shuffle: playback.shuffle,
          repeat: playback.repeat,
          track: spotifyTrack && {
            id: spotifyTrack.id ?? spotifyTrack.uri,
            url: spotifyTrack.uri,
            title: spotifyTrack.name,
            duration: nowPlaying.duration,
            progress: nowPlaying.getProgress(),
          },
          playlist: spotify.context && {
            id: spotify.context.playlistId ?? spotify.context.uri,
            title: spotify.context.name ?? "Spotify",
          },
        });
        return;
      }
      let track = undefined;
      if (playback.track && playback.playback && playback.queue) {
        track = {
          ...playback.track,
          ...playback.playback,
        };
      }
      let playlist = undefined;
      if (playback.queue?.playlistId) {
        playlist = {
          id: playback.queue.playlistId,
          title: playlists.playlists.byId[playback.queue.playlistId]?.title,
        };
      }
      window.player.playlistPlaybackReply({
        playing: playback.playing,
        volume: playback.volume,
        muted: playback.muted,
        shuffle: playback.shuffle,
        repeat: playback.repeat,
        track,
        playlist,
      });
    });

    return () => {
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REQUEST"
      );
    };
  }, [playback, nowPlaying, spotify.playback, spotify.context]);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_GET_ALL_REQUEST", () => {
      window.player.playlistGetAllReply({
        playlists: playlists.playlists.allIds.map(
          (id) => playlists.playlists.byId[id]
        ),
        tracks: Object.values(playlists.tracks),
      });
    });

    return () => {
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_GET_ALL_REQUEST"
      );
    };
  }, [playlists]);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_PLAY", () => {
      if (nowPlaying.hasTrack) {
        controls.setPlaying(true);
      }
    });

    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_PAUSE", () => {
      if (nowPlaying.hasTrack) {
        controls.setPlaying(false);
      }
    });

    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_SEEK", (args) => {
      const to = args[0];
      if (nowPlaying.hasTrack) {
        // Clamp playback and seek
        controls.seek(Math.min(Math.max(to, 0), nowPlaying.duration));
      }
    });

    return () => {
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAYBACK_PLAY");
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAYBACK_PAUSE");
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAYBACK_SEEK");
    };
  }, [nowPlaying.hasTrack, nowPlaying.duration, controls]);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_MUTE", (args) => {
      const muted = args[0];
      dispatch(mute(muted));
    });

    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_VOLUME", (args) => {
      const volume = args[0];
      dispatch(adjustVolume(volume));
    });

    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_SHUFFLE", (args) => {
      const shuffled = args[0];
      dispatch(shuffle(shuffled));
    });

    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_REPEAT", (args) => {
      const repeated = args[0];
      dispatch(repeat(repeated));
    });

    return () => {
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAYBACK_MUTE");
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_PLAYBACK_VOLUME"
      );
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_PLAYBACK_SHUFFLE"
      );
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_PLAYBACK_REPEAT"
      );
    };
  }, []);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_NEXT", () => {
      controls.next();
    });

    return () => {
      window.player.removeAllListeners("PLAYER_REMOTE_PLAYLIST_PLAYBACK_NEXT");
    };
  }, [controls]);

  useEffect(() => {
    window.player.on("PLAYER_REMOTE_PLAYLIST_PLAYBACK_PREVIOUS", () => {
      controls.previous();
    });

    return () => {
      window.player.removeAllListeners(
        "PLAYER_REMOTE_PLAYLIST_PLAYBACK_PREVIOUS"
      );
    };
  }, [controls]);

  return <></>;
}
