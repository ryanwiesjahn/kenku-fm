export interface PlaylistPlaybackReply {
  playing: boolean;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: "off" | "track" | "playlist";
  track?: {
    id: string;
    url: string;
    title: string;
    duration: number;
    progress: number;
  };
  playlist?: {
    id: string;
    title: string;
  };
}

export interface SoundboardPlaybackReply {
  sounds: {
    id: string;
    url: string;
    title: string;
    loop: boolean;
    volume: number;
    fadeIn: number;
    fadeOut: number;
    duration: number;
    progress: number;
  }[];
}

export interface PlaylistsReply {
  playlists: {
    tracks: string[];
    background: string;
    title: string;
    id: string;
  }[];
  tracks: {
    id: string;
    url: string;
    title: string;
  }[];
}

export interface SoundboardsReply {
  soundboards: {
    sounds: string[];
    background: string;
    title: string;
    id: string;
  }[];
  sounds: {
    id: string;
    url: string;
    title: string;
    loop: boolean;
    volume: number;
    fadeIn: number;
    fadeOut: number;
  }[];
}

/** How playlist tracks transition from one to the next */
export interface PlaylistTransition {
  /** Seconds for the outgoing track to fade out and the incoming track to fade in */
  fadeDuration: number;
  /**
   * Percent (0-100) of the fades that overlap.
   * 100 fades both at the same time, 0 fades out completely before fading in.
   */
  crossfade: number;
  /**
   * Fade the incoming track in on a track change.
   * Off starts it at full volume while the outgoing track still fades out.
   */
  fadeInNewTrack: boolean;
  /** Fade when a track is selected or skipped to with next/previous */
  fadeOnManualChange: boolean;
  /** Fade into the next track when the current one ends */
  fadeOnNaturalChange: boolean;
  /** Fade out on pause and back in on resume */
  fadeOnPause: boolean;
}

export const defaultPlaylistTransition: PlaylistTransition = {
  fadeDuration: 1,
  crossfade: 100,
  fadeInNewTrack: true,
  fadeOnManualChange: true,
  fadeOnNaturalChange: true,
  fadeOnPause: true,
};
