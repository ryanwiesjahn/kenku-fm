import React, { useEffect, useMemo } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";

import { RootState } from "../../app/store";
import { useSelector, useDispatch } from "react-redux";
import {
  decreaseTabPlayingMedia,
  editTab,
  increaseTabPlayingMedia,
} from "./tabsSlice";

import { PageBar } from "./PageBar";
import { closePage, openPage } from "./pages";
import { WindowControls } from "../../common/WindowControls";
import { showWindowControls } from "../../common/showWindowControls";
import { getBounds } from "./getBounds";
import {
  decreasePlayingMedia,
  increasePlayingMedia,
} from "../player/playerSlice";
import { editBookmark } from "../bookmarks/bookmarksSlice";

/**
 * Safely parse a URL string. Returns a URL object if valid, otherwise null.
 * Logs a warning when the URL is malformed.
 */
export const safeURL = (urlString: string): URL | null => {
  try {
    return new URL(urlString);
  } catch {
    console.warn(`Invalid URL detected: ${urlString}`);
    return null;
  }
};

export function Tabs() {
  const dispatch = useDispatch();
  const player = useSelector((state: RootState) => state.player);
  const tabs = useSelector((state: RootState) => state.tabs);
  const bookmarks = useSelector((state: RootState) => state.bookmarks);
  const settings = useSelector((state: RootState) => state.settings);

  const selectedTab = useMemo(() => tabs.tabs.byId[tabs.selectedTab], [tabs]);

  const isPlayer = useMemo(
    () => tabs.selectedTab === player.tab.id,
    [tabs.selectedTab, player.tab],
  );

  useEffect(() => {
    window.kenku.on("BROWSER_VIEW_DID_NAVIGATE", (args) => {
      const viewId = args[0];
      const url = args[1];
      dispatch(editTab({ id: viewId, url }));
    });
    window.kenku.on("BROWSER_VIEW_TITLE_UPDATED", (args) => {
      const viewId = args[0];
      const title = args[1];
      if (viewId === player.tab.id) {
        return;
      }
      dispatch(editTab({ id: viewId, title }));
    });
    window.kenku.on("BROWSER_VIEW_FAVICON_UPDATED", (args) => {
      const viewId = args[0];
      const favicons = args[1];

      if (viewId === player.tab.id) {
        return;
      }

      let validFavicons: string[] = [];
      if (Array.isArray(favicons)) {
        favicons.forEach((favicon) => {
          const url = safeURL(favicon);
          if (url) {
            validFavicons.push(favicon);
          }
        });
      }

      if (validFavicons.length === 0) {
        return;
      }

      const tab = tabs.tabs.byId[viewId];

      const getHostname = (url: URL) => {
        const hostname = url.hostname;

        return hostname;
      };

      if (tab) {
        const tabUrlObj = safeURL(tab.url);
        if (!tabUrlObj) {
          return;
        }
        const tabUrl = getHostname(tabUrlObj);

        const bookmarkItems = Object.values(bookmarks.bookmarks.byId);
        const hasMatch = bookmarkItems.filter((bookmark) => {
          const bookmarkUrlObj = safeURL(bookmark.url);
          if (!bookmarkUrlObj) return false;
          const url = getHostname(bookmarkUrlObj);
          return url === tabUrl;
        });

        if (hasMatch.length > 0) {
          hasMatch.forEach((match) => {
            dispatch(editBookmark({ id: match.id, icon: validFavicons[0] }));
          });
        }
      }

      dispatch(editTab({ id: viewId, icon: validFavicons[0] || "" }));
    });
    window.kenku.on("BROWSER_VIEW_MEDIA_STARTED_PLAYING", (args) => {
      const viewId = args[0];
      if (viewId === player.tab.id) {
        dispatch(increasePlayingMedia());
      } else {
        dispatch(increaseTabPlayingMedia(viewId));
      }
    });
    window.kenku.on("BROWSER_VIEW_MEDIA_PAUSED", (args) => {
      const viewId = args[0];
      if (viewId === player.tab.id) {
        dispatch(decreasePlayingMedia());
      } else {
        dispatch(decreaseTabPlayingMedia(viewId));
      }
    });
    window.kenku.on("BROWSER_VIEW_NEW_TAB", (args) => {
      openPage(dispatch, { url: args[0] ?? "" });
    });
    window.kenku.on("BROWSER_VIEW_CLOSE_TAB", () => {
      const id = tabs.selectedTab;
      // The player can't be closed
      if (id && id !== player.tab.id) {
        closePage(dispatch, {
          id,
          pageIds: tabs.tabs.allIds,
          selectedId: id,
          playerId: player.tab.id,
        });
      }
    });

    return () => {
      window.kenku.removeAllListeners("BROWSER_VIEW_DID_NAVIGATE");
      window.kenku.removeAllListeners("BROWSER_VIEW_TITLE_UPDATED");
      window.kenku.removeAllListeners("BROWSER_VIEW_FAVICON_UPDATED");
      window.kenku.removeAllListeners("BROWSER_VIEW_MEDIA_STARTED_PLAYING");
      window.kenku.removeAllListeners("BROWSER_VIEW_MEDIA_PAUSED");
      window.kenku.removeAllListeners("BROWSER_VIEW_NEW_TAB");
      window.kenku.removeAllListeners("BROWSER_VIEW_CLOSE_TAB");
    };
  }, [player.tab.id, tabs]);

  useEffect(() => {
    if (tabs.selectedTab) {
      const bounds = getBounds();
      window.kenku.setBrowserViewBounds(
        tabs.selectedTab,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
      );
    }
  }, [settings.urlBarEnabled, isPlayer, tabs.selectedTab]);

  function handleURLChange(url: string) {
    dispatch(editTab({ id: tabs.selectedTab, url }));
  }

  const showBar = !isPlayer && Boolean(selectedTab);

  // The player fills the window to the top; a web page gets its bar above it.
  // Without the macOS title bar, the window controls need a strip of their own.
  return (
    <Stack sx={{ flexGrow: 1, minWidth: 0 }} id="controls">
      {(showBar || showWindowControls) && (
        <Stack
          direction="row"
          alignItems="center"
          onDoubleClick={(e) =>
            e.target === e.currentTarget && window.kenku.toggleMaximize()
          }
          sx={{
            WebkitAppRegion: "drag",
            "& button, & input, & form": { WebkitAppRegion: "no-drag" },
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {showBar && selectedTab && (
              <PageBar page={selectedTab} onURLChange={handleURLChange} />
            )}
          </Box>
          {showWindowControls && <WindowControls />}
        </Stack>
      )}
    </Stack>
  );
}
