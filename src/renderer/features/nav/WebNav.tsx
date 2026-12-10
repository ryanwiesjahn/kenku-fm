import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import Add from "@mui/icons-material/AddRounded";
import Close from "@mui/icons-material/CloseRounded";
import Language from "@mui/icons-material/LanguageRounded";
import MoreHoriz from "@mui/icons-material/MoreHorizRounded";
import VolumeOff from "@mui/icons-material/VolumeOffRounded";
import VolumeUp from "@mui/icons-material/VolumeUpRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import { RootState } from "../../app/store";
import { ink, lamp } from "../../app/tokens";
import { SortableItem } from "../../common/SortableItem";
import {
  Bookmark,
  moveBookmark,
  removeBookmark,
} from "../bookmarks/bookmarksSlice";
import { BookmarkSettings } from "../bookmarks/BookmarkSettings";
import { closePage, findOpenPage, openPage } from "../tabs/pages";
import { editTab, selectTab, Tab } from "../tabs/tabsSlice";
import { NavHeading, NavRow, sidebarMenuProps } from "./NavRow";

function Favicon({ src }: { src?: string }) {
  return src ? (
    <img src={src} alt="" />
  ) : (
    <Language sx={{ color: ink.textMuted }} />
  );
}

const smallIcon = { fontSize: "1rem" } as const;

/** Sound from a page reaches the players too, so it shows and can be muted */
function MediaToggle({ page }: { page: Tab }) {
  const dispatch = useDispatch();
  if (page.playingMedia === 0 && !page.muted) return null;
  return (
    <IconButton
      title={page.muted ? "Unmute page" : "Mute page"}
      size="small"
      aria-label={page.muted ? `Unmute ${page.title}` : `Mute ${page.title}`}
      onClick={() => {
        window.kenku.setMuted(page.id, !page.muted);
        dispatch(editTab({ id: page.id, muted: !page.muted }));
      }}
      sx={{ color: page.muted ? ink.textMuted : lamp.go }}
    >
      {page.muted ? <VolumeOff sx={smallIcon} /> : <VolumeUp sx={smallIcon} />}
    </IconButton>
  );
}

function OpenPages() {
  const dispatch = useDispatch();
  const tabs = useSelector((state: RootState) => state.tabs);
  const playerId = useSelector((state: RootState) => state.player.tab.id);
  const settingsOpen = useSelector((state: RootState) => state.ui.settingsOpen);
  const pages = tabs.tabs.allIds
    .map((id) => tabs.tabs.byId[id])
    .filter(Boolean);

  return (
    <>
      {pages.map((page) => (
        <NavRow
          key={page.id}
          icon={<Favicon src={page.icon} />}
          label={page.title || page.url || "New page"}
          selected={!settingsOpen && tabs.selectedTab === page.id}
          onClick={() => dispatch(selectTab(page.id))}
          status={<MediaToggle page={page} />}
          actions={
            <IconButton
              size="small"
              aria-label={`Close ${page.title}`}
              onClick={() =>
                closePage(dispatch, {
                  id: page.id,
                  pageIds: tabs.tabs.allIds,
                  selectedId: tabs.selectedTab,
                  playerId,
                })
              }
            >
              <Close sx={smallIcon} />
            </IconButton>
          }
        />
      ))}
    </>
  );
}

function BookmarkRow({ bookmark }: { bookmark: Bookmark }) {
  const dispatch = useDispatch();
  const tabs = useSelector((state: RootState) => state.tabs);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [editing, setEditing] = useState(false);

  function open() {
    const pages = tabs.tabs.allIds.map((id) => tabs.tabs.byId[id]);
    const page = findOpenPage(pages, bookmark.url);
    if (page) dispatch(selectTab(page.id));
    else openPage(dispatch, bookmark);
  }

  return (
    <>
      <NavRow
        icon={<Favicon src={bookmark.icon} />}
        label={bookmark.title}
        onClick={open}
        onDoubleClick={() => setEditing(true)}
        actions={
          <IconButton
            size="small"
            aria-label={`More for ${bookmark.title}`}
            aria-haspopup="menu"
            onClick={(event) => setMenu(event.currentTarget)}
          >
            <MoreHoriz sx={smallIcon} />
          </IconButton>
        }
      />
      <Menu
        anchorEl={menu}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        {...sidebarMenuProps}
      >
        <MenuItem
          onClick={() => {
            setMenu(null);
            setEditing(true);
          }}
        >
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenu(null);
            dispatch(removeBookmark(bookmark.id));
          }}
        >
          Delete
        </MenuItem>
      </Menu>
      <BookmarkSettings
        bookmark={bookmark}
        open={editing}
        onClose={() => setEditing(false)}
      />
    </>
  );
}

function Bookmarks() {
  const dispatch = useDispatch();
  const bookmarks = useSelector(
    (state: RootState) => state.bookmarks.bookmarks,
  );
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 10 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const items = bookmarks.allIds
    .map((id) => bookmarks.byId[id])
    .filter(Boolean);

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) {
      dispatch(moveBookmark({ active: active.id, over: over.id }));
    }
  }

  if (items.length === 0) {
    return (
      <Box
        sx={{ px: 2.25, py: 0.75, fontSize: "0.8125rem", color: ink.textMuted }}
      >
        Bookmark a page from its address bar to keep it here.
      </Box>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((bookmark) => (
          <SortableItem key={bookmark.id} id={bookmark.id}>
            <BookmarkRow bookmark={bookmark} />
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  );
}

/** Web pages: the ones open now, then bookmarks to open again */
export function WebNav() {
  const dispatch = useDispatch();
  const hasPages = useSelector(
    (state: RootState) => state.tabs.tabs.allIds.length > 0,
  );

  return (
    <nav aria-label="Web">
      <NavHeading
        action={
          <IconButton
            title="New page (⌘T)"
            size="small"
            aria-label="New page"
            onClick={() => openPage(dispatch)}
          >
            <Add sx={smallIcon} />
          </IconButton>
        }
      >
        Web
      </NavHeading>
      <OpenPages />
      {hasPages && (
        <Box sx={{ mx: 2, my: 1, borderTop: `1px solid ${ink.rule}` }} />
      )}
      <Bookmarks />
    </nav>
  );
}
