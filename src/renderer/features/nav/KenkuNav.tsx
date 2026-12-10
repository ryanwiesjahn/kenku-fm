import React from "react";
import { useDispatch, useSelector } from "react-redux";

import GraphicEq from "@mui/icons-material/GraphicEqRounded";
import LibraryMusic from "@mui/icons-material/LibraryMusicRounded";
import QueueMusic from "@mui/icons-material/QueueMusicRounded";

import { RootState } from "../../app/store";
import { selectTab } from "../tabs/tabsSlice";
import { NavRow } from "./NavRow";

const PAGES = [
  {
    path: "/",
    label: "Library",
    icon: <LibraryMusic />,
    // The Spotify pages open from the library, so they stay under it
    matches: (path: string) => path === "/" || path.startsWith("/spotify"),
  },
  {
    path: "/playlists",
    label: "Local playlists",
    icon: <QueueMusic />,
    matches: (path: string) => path.startsWith("/playlists"),
  },
  {
    path: "/soundboards",
    label: "Effects",
    icon: <GraphicEq />,
    matches: (path: string) => path.startsWith("/soundboards"),
  },
];

/** The player's pages: picking one brings the player forward on that page */
export function KenkuNav() {
  const dispatch = useDispatch();
  const player = useSelector((state: RootState) => state.player);
  const showingPlayer = useSelector(
    (state: RootState) =>
      !state.ui.settingsOpen && state.tabs.selectedTab === player.tab.id,
  );

  return (
    <nav aria-label="Kenku">
      {PAGES.map((page) => (
        <NavRow
          key={page.path}
          icon={page.icon}
          label={page.label}
          selected={showingPlayer && page.matches(player.path)}
          onClick={() => {
            if (player.tab.id === -1) return;
            dispatch(selectTab(player.tab.id));
            // A second click on a page returns to its top level
            window.kenku.playerNavigate(page.path);
          }}
        />
      ))}
    </nav>
  );
}
