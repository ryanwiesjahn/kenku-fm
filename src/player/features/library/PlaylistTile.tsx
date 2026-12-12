import React from "react";

import Box from "@mui/material/Box";

import { fontFamily } from "../../../renderer/app/tokens";

// Built at runtime: the build targets ES5, which can't parse the `u` flag
const EMOJI = new RegExp(
  "^(?:\\p{Extended_Pictographic}|\\p{Regional_Indicator})",
  "u"
);
// Shown as an emoji, not text like © or ™
const EMOJI_STYLE = new RegExp(
  "\\p{Emoji_Presentation}|\\uFE0F|\\p{Regional_Indicator}",
  "u"
);
const LETTER = new RegExp("[\\p{L}\\p{N}]", "u");

type SegmenterLike = {
  segment(text: string): Iterable<{ segment: string }>;
};
const graphemes: SegmenterLike | undefined = (Intl as any).Segmenter
  ? new (Intl as any).Segmenter(undefined, { granularity: "grapheme" })
  : undefined;

/** The emoji a name starts with, whole, so flags and skin tones stay joined */
export function leadingEmoji(name: string): string | undefined {
  const trimmed = name.trim();
  if (!graphemes || !EMOJI.test(trimmed)) return undefined;
  for (const { segment } of graphemes.segment(trimmed)) {
    return EMOJI_STYLE.test(segment) ? segment : undefined;
  }
  return undefined;
}

/** The first two letters or digits of a name, "Dark forest" → "Da" */
export function nameInitials(name: string): string {
  const chars = Array.from(name).filter((char) => LETTER.test(char));
  if (chars.length === 0) return "♪";
  return chars[0].toLocaleUpperCase() + (chars[1] ?? "").toLocaleLowerCase();
}

/**
 * Hues that stay rich when dark. Yellow-greens and olives turn muddy at this
 * lightness, so they're left out.
 */
const HUES = [20, 45, 150, 175, 200, 225, 250, 275, 300, 330, 355];

/** FNV-1a, so a name always lands on the same hue */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * A muted colour for a name: dark and low in chroma so it sits on the navy
 * ground without competing with the lamps
 */
export function tileColors(name: string) {
  const hue = HUES[hash(name.trim().toLowerCase()) % HUES.length];
  return {
    background: `oklch(0.31 0.05 ${hue})`,
    text: `oklch(0.84 0.07 ${hue})`,
  };
}

/** A playlist's square: its leading emoji, or its first two letters */
export function PlaylistTile({
  name,
  radius = 0.5,
}: {
  name: string;
  /** Theme spacing units */
  radius?: number;
}) {
  const emoji = leadingEmoji(name);
  const colors = tileColors(name);
  return (
    <Box
      aria-hidden
      sx={{
        width: "100%",
        aspectRatio: "1 / 1",
        borderRadius: radius,
        background: colors.background,
        boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.06)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        containerType: "inline-size",
        userSelect: "none",
      }}
    >
      {emoji ? (
        <Box
          component="span"
          sx={{
            fontSize: "42cqi",
            lineHeight: 1,
          }}
        >
          {emoji}
        </Box>
      ) : (
        <Box
          component="span"
          sx={{
            fontFamily: fontFamily.display,
            fontWeight: 800,
            fontSize: "34cqi",
            lineHeight: 1,
            letterSpacing: "-0.02em",
            color: colors.text,
          }}
        >
          {nameInitials(name)}
        </Box>
      )}
    </Box>
  );
}
