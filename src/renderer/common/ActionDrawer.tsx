import React, { useRef } from "react";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import SettingsIcon from "@mui/icons-material/SettingsRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import { Toolbar, Stack } from "@mui/material";
import { OutputPicker } from "../features/output/OutputPicker";
import { InputListItems } from "../features/input/InputListItems";
import { KenkuNav } from "../features/nav/KenkuNav";
import { WebNav } from "../features/nav/WebNav";
import { usePlayerView } from "../features/player/usePlayerView";
import { closeSettings, openSettings } from "../app/uiSlice";
import { ink } from "../app/tokens";

import { RootState } from "../app/store";
import { useDispatch, useSelector } from "react-redux";

import icon from "../../assets/icon.svg";
import { useHideScrollbar } from "./useHideScrollbar";
import { showWindowControls } from "./showWindowControls";

export const drawerWidth = 240;

export function ActionDrawer() {
  const settings = useSelector((state: RootState) => state.settings);
  const dispatch = useDispatch();
  const settingsOpen = useSelector((state: RootState) => state.ui.settingsOpen);
  usePlayerView();

  const scrollRef = useRef<HTMLDivElement>(null);
  const hideScrollbar = useHideScrollbar(scrollRef);

  return (
    <Box component="nav" sx={{ width: drawerWidth, flexShrink: 0 }}>
      <Drawer
        variant="permanent"
        sx={{
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: drawerWidth,
            border: "none",
            // Its own surface, ruled off from the pages beside it
            borderRight: `1px solid ${ink.rule}`,
            bgcolor: ink.panel,
            overflowY: "initial",
          },
        }}
        open
      >
        <Toolbar
          sx={{
            justifyContent: showWindowControls ? "space-between" : "end",
            bgcolor: ink.panel,
            px: 1,
            WebkitAppRegion: "drag",
            minHeight: "52px",
          }}
          disableGutters
          variant="dense"
          onDoubleClick={(e) =>
            e.target === e.currentTarget && window.kenku.toggleMaximize()
          }
        >
          {showWindowControls && (
            <Box sx={{ width: "36px", height: "36px", m: 1 }}>
              <img src={icon} />
            </Box>
          )}
          <IconButton
            onClick={() =>
              dispatch(settingsOpen ? closeSettings() : openSettings())
            }
            aria-label={settingsOpen ? "Close settings" : "Settings"}
            // Native tooltip: the views would cover a drawn one
            title={settingsOpen ? "Close settings (Esc)" : "Settings"}
            sx={{
              WebkitAppRegion: "no-drag",
              bgcolor: settingsOpen ? ink.raisedHigh : undefined,
            }}
          >
            {settingsOpen ? <CloseIcon /> : <SettingsIcon />}
          </IconButton>
        </Toolbar>
        <Box
          sx={{ overflowY: "auto", flex: 1 }}
          ref={scrollRef}
          {...hideScrollbar}
        >
          <Stack sx={{ pt: 1, pb: 2 }}>
            <KenkuNav />
            <WebNav />
            {settings.externalInputsEnabled && (
              <Box sx={{ mt: 1 }}>
                <InputListItems />
              </Box>
            )}
          </Stack>
        </Box>
        <OutputPicker onOpenSettings={() => dispatch(openSettings())} />
      </Drawer>
    </Box>
  );
}
