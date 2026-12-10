/**
 * Bottom space a scrolling page reserves so its last row clears the player
 * bar. The bar keeps `--player-bar-height` in step with its own height,
 * which grows while soundboard sounds are playing.
 */
export const PLAYER_BAR_SPACE = "calc(var(--player-bar-height, 80px) + 24px)";
