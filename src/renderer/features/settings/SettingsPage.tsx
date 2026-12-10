import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Slider from "@mui/material/Slider";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { RootState } from "../../app/store";
import { easeOut, ink, lamp, runningLight } from "../../app/tokens";
import { closeSettings } from "../../app/uiSlice";
import { setStatus } from "../connection/connectionSlice";
import {
  setCrossfade,
  setDiscordToken,
  setExternalInputsEnabled,
  setFadeDuration,
  setFadeInNewTrack,
  setFadeOnManualChange,
  setFadeOnNaturalChange,
  setFadeOnPause,
  setMultipleInputsEnabled,
  setMultipleOutputsEnabled,
  setRemoteAddress,
  setRemoteEnabled,
  setRemotePort,
  setStreamingMode,
  setURLBarEnabled,
  StreamingMode,
} from "./settingsSlice";

const SECTIONS = [
  { id: "discord", label: "Discord" },
  { id: "playback", label: "Playback" },
  { id: "web", label: "Web pages" },
  { id: "audio", label: "Audio" },
  { id: "remote", label: "Remote" },
] as const;

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      component="section"
      id={`settings-${id}`}
      aria-labelledby={`settings-${id}-title`}
      sx={{ scrollMarginTop: 96, pb: 5 }}
    >
      <Typography
        id={`settings-${id}-title`}
        variant="h4"
        component="h2"
        sx={{ pb: 1.5, borderBottom: `1px solid ${ink.ruleStrong}` }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

/** One setting: what it is and does on the left, its control on the right */
function Row({
  label,
  help,
  htmlFor,
  labelId,
  disabled,
  children,
  stacked,
}: {
  label: string;
  help?: React.ReactNode;
  htmlFor?: string;
  labelId?: string;
  disabled?: boolean;
  children: React.ReactNode;
  /** Put the control under the label, for wide controls like sliders */
  stacked?: boolean;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: stacked ? "1fr" : "minmax(0, 1fr) auto",
        alignItems: "center",
        columnGap: 4,
        rowGap: 1.5,
        py: 2.25,
        borderBottom: `1px solid ${ink.rule}`,
        // Muted, not faded, so disabled text still meets 4.5:1
        "& .settings-label": { color: disabled ? ink.textMuted : ink.text },
        "& .settings-help": { color: disabled ? ink.textMuted : ink.textSecondary },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          component={htmlFor ? "label" : "div"}
          htmlFor={htmlFor}
          id={labelId}
          className="settings-label"
          sx={{ display: "block", fontWeight: 600 }}
        >
          {label}
        </Typography>
        {help && (
          <Typography
            variant="body2"
            className="settings-help"
            sx={{ mt: 0.5, maxWidth: 520 }}
          >
            {help}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          justifySelf: stacked ? "stretch" : "end",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

function ToggleRow({
  id,
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  help?: React.ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Row label={label} help={help} htmlFor={id} disabled={disabled}>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </Row>
  );
}

const CONNECTION = {
  ready: { color: lamp.go, label: "Connected" },
  connecting: { color: lamp.start, label: "Connecting" },
  disconnected: { color: lamp.off, label: "Not connected" },
} as const;

function DiscordSection() {
  const dispatch = useDispatch();
  const status = useSelector((state: RootState) => state.connection.status);
  const settings = useSelector((state: RootState) => state.settings);
  const connection = CONNECTION[status];

  function handleConnect() {
    if (status === "disconnected") {
      dispatch(setStatus("connecting"));
      window.kenku.connect(settings.discordToken);
    } else {
      window.kenku.disconnect();
    }
  }

  return (
    <Section id="discord" title="Discord">
      <Row
        label="Bot token"
        htmlFor="settings-token"
        help={
          <>
            Kenku plays into voice channels through your own Discord bot.{" "}
            <Link
              href="https://kenku.fm/docs/getting-a-discord-token"
              target="_blank"
              rel="noopener noreferrer"
            >
              Where do I get a token?
            </Link>
          </>
        }
        stacked
      >
        <TextField
          id="settings-token"
          type="password"
          size="small"
          autoComplete="off"
          placeholder="Paste your bot's token"
          value={settings.discordToken}
          onChange={(event) => dispatch(setDiscordToken(event.target.value))}
          disabled={status !== "disconnected"}
          sx={{ flex: 1, maxWidth: 420 }}
        />
        <Button
          variant={status === "ready" ? "outlined" : "contained"}
          disabled={status === "connecting" || !settings.discordToken}
          onClick={handleConnect}
          sx={{ minWidth: 112 }}
        >
          {status === "connecting" ? (
            <CircularProgress size={20} />
          ) : status === "ready" ? (
            "Disconnect"
          ) : (
            "Connect"
          )}
        </Button>
        <Box
          role="status"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: ink.textSecondary,
            fontSize: "0.875rem",
          }}
        >
          <Box
            aria-hidden
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: connection.color,
            }}
          />
          {connection.label}
        </Box>
      </Row>
      <ToggleRow
        id="settings-multiple-outputs"
        label="Play to more than one channel"
        help="Pick several voice channels in the output menu, one per server, and play to all of them at once."
        checked={settings.multipleOutputsEnabled}
        onChange={(checked) => dispatch(setMultipleOutputsEnabled(checked))}
      />
    </Section>
  );
}

function PlaybackSection() {
  const dispatch = useDispatch();
  const settings = useSelector((state: RootState) => state.settings);
  const fadeEnabled = settings.fadeDuration > 0;
  const trackFadeEnabled =
    fadeEnabled &&
    (settings.fadeOnManualChange || settings.fadeOnNaturalChange);

  return (
    <Section id="playback" title="Playback">
      <Row
        label="Fade length"
        labelId="settings-fade-label"
        help="How long a track fades in and out. Off cuts straight from one track to the next."
        stacked
      >
        <Slider
          aria-labelledby="settings-fade-label"
          value={settings.fadeDuration}
          min={0}
          max={10}
          step={0.5}
          onChange={(_, value) => dispatch(setFadeDuration(value as number))}
          sx={{ flex: 1, maxWidth: 420 }}
        />
        <Typography
          sx={{
            minWidth: 48,
            textAlign: "right",
            fontVariantNumeric: "tabular-nums",
            color: ink.textSecondary,
          }}
        >
          {fadeEnabled ? `${settings.fadeDuration}s` : "Off"}
        </Typography>
      </Row>
      <Row
        label="Crossfade"
        labelId="settings-crossfade-label"
        help="How much the old track's fade out overlaps the start of the new one."
        disabled={!trackFadeEnabled}
        stacked
      >
        <Slider
          aria-labelledby="settings-crossfade-label"
          value={settings.crossfade}
          min={0}
          max={100}
          step={5}
          disabled={!trackFadeEnabled}
          onChange={(_, value) => dispatch(setCrossfade(value as number))}
          sx={{ flex: 1, maxWidth: 420 }}
        />
        <Typography
          sx={{
            minWidth: 48,
            textAlign: "right",
            fontVariantNumeric: "tabular-nums",
            color: ink.textSecondary,
          }}
        >
          {settings.crossfade}%
        </Typography>
      </Row>
      <Row
        label="Track change"
        labelId="settings-fade-style-label"
        help={
          settings.fadeInNewTrack
            ? "The old track fades out and the new one fades in."
            : "The old track fades out and the new one starts at full volume."
        }
        disabled={!trackFadeEnabled}
      >
        <Select
          size="small"
          labelId="settings-fade-style-label"
          value={settings.fadeInNewTrack ? "outIn" : "out"}
          disabled={!trackFadeEnabled}
          onChange={(event) =>
            dispatch(setFadeInNewTrack(event.target.value === "outIn"))
          }
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="outIn">Fade out and in</MenuItem>
          <MenuItem value="out">Fade out only</MenuItem>
        </Select>
      </Row>
      <ToggleRow
        id="settings-fade-select"
        label="Fade when choosing a track"
        checked={settings.fadeOnManualChange}
        disabled={!fadeEnabled}
        onChange={(checked) => dispatch(setFadeOnManualChange(checked))}
      />
      <ToggleRow
        id="settings-fade-end"
        label="Fade when a track ends"
        checked={settings.fadeOnNaturalChange}
        disabled={!fadeEnabled}
        onChange={(checked) => dispatch(setFadeOnNaturalChange(checked))}
      />
      <ToggleRow
        id="settings-fade-pause"
        label="Fade on pause and resume"
        checked={settings.fadeOnPause}
        disabled={!fadeEnabled}
        onChange={(checked) => dispatch(setFadeOnPause(checked))}
      />
    </Section>
  );
}

function WebSection() {
  const dispatch = useDispatch();
  const urlBarEnabled = useSelector(
    (state: RootState) => state.settings.urlBarEnabled,
  );
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  async function handleClear() {
    setClearing(true);
    await window.kenku.clearCache();
    setClearing(false);
    setCleared(true);
  }

  return (
    <Section id="web" title="Web pages">
      <ToggleRow
        id="settings-url-bar"
        label="Show the address bar"
        help="Back, forward, reload and the address above a web page. Off shows only the page's title."
        checked={urlBarEnabled}
        onChange={(checked) => dispatch(setURLBarEnabled(checked))}
      />
      <Row
        label="Clear cache"
        help="Can fix a web page that won't load. This also signs you out of websites, Spotify's web player included."
      >
        {cleared && !clearing && (
          <Typography
            variant="body2"
            role="status"
            sx={{ color: ink.textSecondary }}
          >
            Cleared
          </Typography>
        )}
        <Button
          variant="outlined"
          onClick={handleClear}
          disabled={clearing}
          sx={{ minWidth: 112 }}
        >
          {clearing ? <CircularProgress size={20} /> : "Clear cache"}
        </Button>
      </Row>
    </Section>
  );
}

function AudioSection() {
  const dispatch = useDispatch();
  const settings = useSelector((state: RootState) => state.settings);
  const [modeChanged, setModeChanged] = useState(false);

  return (
    <Section id="audio" title="Audio">
      <Row
        label="Streaming mode"
        labelId="settings-streaming-label"
        help={
          modeChanged ? (
            <Box component="span" sx={{ color: lamp.standby }}>
              Restart Kenku FM to use the new mode.
            </Box>
          ) : (
            "Low latency gets sound to Discord sooner. Performance uses less of your computer."
          )
        }
      >
        <Select
          size="small"
          labelId="settings-streaming-label"
          value={settings.streamingMode}
          onChange={(event) => {
            dispatch(setStreamingMode(event.target.value as StreamingMode));
            setModeChanged(true);
          }}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="lowLatency">Low latency</MenuItem>
          <MenuItem value="performance">Performance</MenuItem>
        </Select>
      </Row>
      <ToggleRow
        id="settings-external-inputs"
        label="External inputs"
        help="Send a microphone or other audio device to Discord too. Inputs show in the sidebar."
        checked={settings.externalInputsEnabled}
        onChange={(checked) => dispatch(setExternalInputsEnabled(checked))}
      />
      <ToggleRow
        id="settings-multiple-inputs"
        label="More than one input at a time"
        checked={settings.multipleInputsEnabled}
        disabled={!settings.externalInputsEnabled}
        onChange={(checked) => dispatch(setMultipleInputsEnabled(checked))}
      />
    </Section>
  );
}

function RemoteSection() {
  const dispatch = useDispatch();
  const settings = useSelector((state: RootState) => state.settings);
  const running = settings.remoteEnabled;

  function handleToggle() {
    if (running) window.kenku.playerStopRemote();
    else
      window.kenku.playerStartRemote(
        settings.remoteAddress,
        settings.remotePort,
      );
    dispatch(setRemoteEnabled(!running));
  }

  return (
    <Section id="remote" title="Remote">
      <Row
        label="Kenku Remote"
        help={
          <>
            Control playback from another app or device over your network.{" "}
            <Link
              href="https://www.kenku.fm/docs/using-kenku-remote"
              target="_blank"
              rel="noopener noreferrer"
            >
              What is Kenku Remote?
            </Link>
          </>
        }
        stacked
      >
        <TextField
          size="small"
          label="Address"
          autoComplete="off"
          value={settings.remoteAddress}
          onChange={(event) => dispatch(setRemoteAddress(event.target.value))}
          disabled={running}
          sx={{ width: 180 }}
        />
        <TextField
          size="small"
          label="Port"
          autoComplete="off"
          value={settings.remotePort}
          onChange={(event) => dispatch(setRemotePort(event.target.value))}
          disabled={running}
          sx={{ width: 100 }}
        />
        <Button
          variant={running ? "outlined" : "contained"}
          onClick={handleToggle}
          disabled={!settings.remoteAddress || !settings.remotePort}
          sx={{ minWidth: 112 }}
        >
          {running ? "Stop" : "Start"}
        </Button>
        {running && (
          <Box
            role="status"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              color: ink.textSecondary,
              fontSize: "0.875rem",
            }}
          >
            <Box
              aria-hidden
              sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: lamp.go,
              }}
            />
            Running
          </Box>
        )}
      </Row>
    </Section>
  );
}

/** Settings as a page of its own, over where the player and web pages show */
export function SettingsPage() {
  const dispatch = useDispatch();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented)
        dispatch(closeSettings());
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dispatch]);

  // Mark the section being read in the index
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0)
          setCurrent(visible[0].target.id.replace("settings-", ""));
      },
      { root, rootMargin: "-80px 0px -60% 0px" },
    );
    SECTIONS.forEach((section) => {
      const element = document.getElementById(`settings-${section.id}`);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={scrollRef}
      role="region"
      aria-label="Settings"
      sx={{
        position: "absolute",
        inset: 0,
        overflowY: "auto",
        bgcolor: ink.ground,
      }}
    >
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          gap: 2,
          px: { xs: 3, md: 5 },
          pt: 2.5,
          pb: 2,
          bgcolor: ink.ground,
          borderBottom: `1px solid ${ink.ruleStrong}`,
          WebkitAppRegion: "drag",
          "& button": { WebkitAppRegion: "no-drag" },
        }}
      >
        <Typography variant="h3" component="h1" sx={{ flex: 1 }}>
          Settings
        </Typography>
        <Typography
          variant="body2"
          sx={{ color: ink.textMuted, fontVariantNumeric: "tabular-nums" }}
        >
          v{window.kenku.version}
        </Typography>
      </Box>
      <Box sx={{ display: "flex", gap: 6, px: { xs: 3, md: 5 }, pt: 4 }}>
        <Box
          component="nav"
          aria-label="Settings sections"
          sx={{
            position: "sticky",
            top: 112,
            alignSelf: "flex-start",
            width: 160,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            gap: 0.25,
            "@media (max-width: 1000px)": { display: "none" },
          }}
        >
          {SECTIONS.map((section) => (
            <ButtonBase
              key={section.id}
              aria-current={current === section.id ? "location" : undefined}
              onClick={() =>
                document
                  .getElementById(`settings-${section.id}`)
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              sx={{
                justifyContent: "flex-start",
                height: 34,
                px: 1.25,
                borderRadius: 1,
                fontSize: "0.875rem",
                fontWeight: current === section.id ? 600 : 500,
                color: current === section.id ? ink.text : ink.textSecondary,
                bgcolor:
                  current === section.id ? ink.raisedHigh : "transparent",
                transition: `background-color 150ms ${easeOut}`,
                "&:hover": {
                  color: ink.text,
                  bgcolor: current === section.id ? ink.raisedHigh : ink.raised,
                },
                "&.Mui-focusVisible": {
                  outline: `2px solid ${runningLight}`,
                  outlineOffset: -2,
                },
              }}
            >
              {section.label}
            </ButtonBase>
          ))}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, maxWidth: 760, pb: 8 }}>
          <DiscordSection />
          <PlaybackSection />
          <WebSection />
          <AudioSection />
          <RemoteSection />
        </Box>
      </Box>
    </Box>
  );
}
