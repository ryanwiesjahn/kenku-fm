import React, { useEffect, useState } from "react";

import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import styled from "@mui/material/styles/styled";
import Alert from "@mui/material/Alert";

import { ActionDrawer } from "../common/ActionDrawer";

import { Tabs } from "../features/tabs/Tabs";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useSettingsEffects } from "../features/settings/useSettingsEffects";
import { RootState } from "./store";
import { useSelector } from "react-redux";
import Box from "@mui/material/Box";

import icon from "../../assets/icon.svg";

import "./App.css";
import Typography from "@mui/material/Typography";

const WallPaper = styled("div")({
  position: "absolute",
  width: "100%",
  height: "100%",
  top: 0,
  left: 0,
  overflow: "hidden",
  background: "#0E1420",
  zIndex: -1,
});

export function App() {
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [fatalError, setFatalError] = useState<string>();
  const settingsOpen = useSelector((state: RootState) => state.ui.settingsOpen);
  const selectedTab = useSelector((state: RootState) => state.tabs.selectedTab);
  useSettingsEffects();

  // Views paint over this window, so the one showing steps aside for settings
  useEffect(() => {
    if (!selectedTab) return;
    if (settingsOpen) window.kenku.hideBrowserView(selectedTab);
    else window.kenku.showBrowserView(selectedTab);
  }, [settingsOpen]);

  useEffect(() => {
    window.kenku.on("MESSAGE", (args) => {
      const message = args[0];
      setMessage(message);
    });
    window.kenku.on("ERROR", (args) => {
      const error = args[0];
      setError(error);
    });
    window.kenku.on("FATAL_ERROR", (args) => {
      const error = args[0];
      setFatalError(error);
    });

    return () => {
      window.kenku.removeAllListeners("MESSAGE");
      window.kenku.removeAllListeners("ERROR");
      window.kenku.removeAllListeners("FATAL_ERROR");
    };
  }, []);

  if (fatalError) {
    return (
      <Stack direction="row">
        <WallPaper />
        <Stack
          position="absolute"
          left="0"
          right="0"
          width="100%"
          height="100%"
          alignItems="center"
          justifyContent="center"
          gap={1}
        >
          <Stack sx={{ width: "68px", height: "68px", m: 1 }}>
            <img src={icon} />
          </Stack>
          <Typography variant="h4" color="white">
            Oops, something went wrong..
          </Typography>
          <Typography variant="body1" color="white">
            {fatalError}
          </Typography>
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack direction="row">
      <WallPaper />
      <ActionDrawer />
      <Box
        sx={{ position: "relative", flexGrow: 1, minWidth: 0, height: "100vh" }}
      >
        <Box sx={{ display: settingsOpen ? "none" : "contents" }}>
          <Tabs />
        </Box>
        {settingsOpen && <SettingsPage />}
      </Box>
      <Snackbar
        open={Boolean(message)}
        autoHideDuration={4000}
        onClose={() => setMessage(undefined)}
        message={message}
        sx={{ maxWidth: "192px" }}
      />
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={8000}
        onClose={() => setError(undefined)}
        sx={{ maxWidth: "192px" }}
      >
        <Alert severity="error">{error}</Alert>
      </Snackbar>
    </Stack>
  );
}
