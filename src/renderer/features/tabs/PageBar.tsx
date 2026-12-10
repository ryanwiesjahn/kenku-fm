import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { v4 as uuid } from "uuid";

import Bookmark from "@mui/icons-material/BookmarkRounded";
import BookmarkBorder from "@mui/icons-material/BookmarkBorderRounded";
import Close from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";

import { RootState } from "../../app/store";
import { ink } from "../../app/tokens";
import { addBookmark, removeBookmark } from "../bookmarks/bookmarksSlice";
import { closePage } from "./pages";
import { safeURL } from "./Tabs";
import { Tab } from "./tabsSlice";
import { URLBar } from "./URLBar";

/** Above a web page: its address and navigation, bookmarking and closing it */
export function PageBar({
  page,
  onURLChange,
}: {
  page: Tab;
  onURLChange: (url: string) => void;
}) {
  const dispatch = useDispatch();
  const tabs = useSelector((state: RootState) => state.tabs);
  const playerId = useSelector((state: RootState) => state.player.tab.id);
  const urlBarEnabled = useSelector(
    (state: RootState) => state.settings.urlBarEnabled,
  );
  const bookmark = useSelector((state: RootState) =>
    Object.values(state.bookmarks.bookmarks.byId).find(
      (item) => item.url === page.url,
    ),
  );
  const canBookmark = Boolean(safeURL(page.url));

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.5,
        pr: 1.5,
        borderBottom: `1px solid ${ink.rule}`,
      }}
    >
      {urlBarEnabled ? (
        <URLBar viewId={page.id} url={page.url} onURLChange={onURLChange} />
      ) : (
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            px: 2.5,
            py: 1.5,
            fontSize: "0.875rem",
            fontWeight: 600,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {page.title}
        </Box>
      )}
      <IconButton
        title={bookmark ? "Remove bookmark" : "Bookmark this page"}
        size="small"
        disabled={!canBookmark}
        aria-label={bookmark ? "Remove bookmark" : "Bookmark this page"}
        aria-pressed={Boolean(bookmark)}
        onClick={() => {
          if (bookmark) dispatch(removeBookmark(bookmark.id));
          else
            dispatch(
              addBookmark({
                id: uuid(),
                url: page.url,
                title: page.title,
                icon: page.icon,
              }),
            );
        }}
      >
        {bookmark ? (
          <Bookmark fontSize="small" />
        ) : (
          <BookmarkBorder fontSize="small" />
        )}
      </IconButton>
      <IconButton
        title="Close page (⌘W)"
        size="small"
        aria-label="Close page"
        onClick={() =>
          closePage(dispatch, {
            id: page.id,
            pageIds: tabs.tabs.allIds,
            selectedId: tabs.selectedTab,
            playerId,
          })
        }
      >
        <Close fontSize="small" />
      </IconButton>
    </Box>
  );
}
