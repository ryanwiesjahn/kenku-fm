import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";

import { easeOut, ink, lamp } from "../../../renderer/app/tokens";
import { RootState } from "../../app/store";
import { Sound } from "../soundboards/soundboardsSlice";
import { selectEffectsSoundboard } from "./sessionsSlice";

type EffectsRailProps = {
  onPlaySound: (sound: Sound) => void;
  onStopSound: (id: string) => void;
  /** The drawer already stops above the GO bar, so it needs no clearance */
  inDrawer?: boolean;
};

/** One soundboard's sounds, layered over whatever cue is live */
export function EffectsRail({ onPlaySound, onStopSound, inDrawer }: EffectsRailProps) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const soundboards = useSelector((state: RootState) => state.soundboards);
  const chosenId = useSelector(
    (state: RootState) => state.sessions.effectsSoundboardId
  );
  const playback = useSelector(
    (state: RootState) => state.soundboardPlayback.playback
  );

  const ids = soundboards.soundboards.allIds;
  const soundboardId =
    chosenId && soundboards.soundboards.byId[chosenId] ? chosenId : ids[0];
  const soundboard = soundboardId
    ? soundboards.soundboards.byId[soundboardId]
    : undefined;

  return (
    <Box
      component="aside"
      aria-label="Effects"
      sx={{
        borderLeft: inDrawer ? undefined : `1px solid ${ink.rule}`,
        flexGrow: inDrawer ? 1 : undefined,
        bgcolor: ink.panel,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
      }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>
          Effects
        </Typography>
        {ids.length > 1 && soundboardId && (
          <Select
            size="small"
            value={soundboardId}
            onChange={(event) => dispatch(selectEffectsSoundboard(event.target.value))}
            inputProps={{ "aria-label": "Soundboard" }}
            sx={{ maxWidth: 180, fontSize: "0.8125rem" }}
          >
            {ids.map((id) => (
              <MenuItem key={id} value={id}>
                {soundboards.soundboards.byId[id].title}
              </MenuItem>
            ))}
          </Select>
        )}
      </Box>
      {!soundboard ? (
        <Box sx={{ px: 2.5, display: "flex", flexDirection: "column", gap: 1.5, alignItems: "flex-start" }}>
          <Typography variant="body2" sx={{ color: ink.textSecondary }}>
            Ambience and one-shot effects play over the live cue. Make a soundboard
            of rain, fire or door creaks to fire them from here.
          </Typography>
          <Button variant="outlined" size="small" onClick={() => navigate("/soundboards")}>
            Create a soundboard
          </Button>
        </Box>
      ) : soundboard.sounds.length === 0 ? (
        <Box sx={{ px: 2.5, display: "flex", flexDirection: "column", gap: 1.5, alignItems: "flex-start" }}>
          <Typography variant="body2" sx={{ color: ink.textSecondary }}>
            “{soundboard.title}” has no sounds yet.
          </Typography>
          <Button variant="outlined" size="small" onClick={() => navigate(`/soundboards/${soundboard.id}`)}>
            Add sounds
          </Button>
        </Box>
      ) : (
        <Box
          sx={{
            px: 2.5,
            pb: inDrawer ? 2 : "calc(var(--player-bar-height, 96px) + 16px)",
            overflowY: "auto",
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 1,
            alignContent: "start",
          }}
        >
          {soundboard.sounds.map((id) => {
            const sound = soundboards.sounds[id];
            if (!sound) return null;
            const playing = playback[id];
            const progress = playing
              ? Math.min(playing.progress / (playing.duration || 1), 1)
              : 0;
            return (
              <ButtonBase
                key={id}
                aria-pressed={Boolean(playing)}
                aria-label={`${playing ? "Stop" : "Play"} ${sound.title}`}
                onClick={() => (playing ? onStopSound(id) : onPlaySound(sound))}
                sx={{
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 0.25,
                  minHeight: 64,
                  p: 1.25,
                  textAlign: "left",
                  borderRadius: 1,
                  bgcolor: playing ? lamp.goWash : ink.raised,
                  boxShadow: `inset 0 0 0 1px ${playing ? lamp.go : ink.rule}`,
                  transition: `background-color 150ms ${easeOut}, box-shadow 150ms ${easeOut}`,
                  "&:hover": { bgcolor: playing ? lamp.goWashHigh : ink.raisedHigh },
                }}
              >
                <Typography sx={{ fontWeight: 600, fontSize: "0.8125rem", lineHeight: 1.3 }}>
                  {sound.title}
                </Typography>
                <Typography variant="caption" sx={{ color: playing ? lamp.go : ink.textMuted }}>
                  {playing ? (sound.loop ? "Looping" : "Playing") : sound.loop ? "Loop" : "Once"}
                </Typography>
                {playing && !sound.loop && (
                  <Box
                    aria-hidden
                    sx={{
                      position: "absolute",
                      left: 0,
                      bottom: 0,
                      height: 2,
                      width: `${progress * 100}%`,
                      bgcolor: lamp.go,
                      transition: "width 1s linear",
                    }}
                  />
                )}
              </ButtonBase>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
