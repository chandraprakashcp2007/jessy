// Shared settings for the brand introduction.

/** Set once the visitor has seen (or skipped) the intro; it then never auto-plays again. */
export const INTRO_SEEN_KEY = "spized.intro.seen";

/** Dispatch on window to play the intro again from anywhere ("Replay intro"). */
export const INTRO_REPLAY_EVENT = "spized:replay-intro";

/**
 * Optional produced film. When these files exist the intro plays the video; otherwise it
 * renders the real-time 3D film. Encode with docs/cinematic-assets.md.
 */
export const INTRO_VIDEO = {
  desktop: "/media/intro/intro-1080p.mp4",
  mobile: "/media/intro/intro-720p.mp4",
  poster: "/media/intro/intro-poster.jpg",
};

/** Real-time film timeline, in seconds. */
export const INTRO_TIMELINE = {
  tunnelEnd: 4.1,
  /** The tunnel waits here, still moving gently, until the garment model has loaded. */
  holdForAssets: 3.4,
  jerseyStart: 4.4,
  titleIn: 8.9,
  fadeOut: 11.9,
  end: 12.7,
};

export function replayIntro() {
  window.dispatchEvent(new Event(INTRO_REPLAY_EVENT));
}
