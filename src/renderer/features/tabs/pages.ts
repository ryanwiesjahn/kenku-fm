import { AppDispatch } from "../../app/store";
import { getBounds } from "./getBounds";
import { addTab, removeTab, selectTab, Tab } from "./tabsSlice";

/** Opens a web page in a new view and shows it */
export async function openPage(
  dispatch: AppDispatch,
  page: { url: string; title?: string; icon?: string } = { url: "" },
) {
  const bounds = getBounds();
  const id = await window.kenku.createBrowserView(
    page.url,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
  );
  dispatch(
    addTab({
      id,
      url: page.url,
      title: page.title || "New page",
      icon: page.icon ?? "",
      playingMedia: 0,
      muted: false,
    }),
  );
  dispatch(selectTab(id));
  return id;
}

/**
 * Closes a web page. When it was showing, the page above it takes its place,
 * or the player when it was the first.
 */
export function closePage(
  dispatch: AppDispatch,
  {
    id,
    pageIds,
    selectedId,
    playerId,
  }: { id: number; pageIds: number[]; selectedId?: number; playerId: number },
) {
  const index = pageIds.indexOf(id);
  const next = pageIds[index - 1] ?? pageIds[index + 1] ?? playerId;
  dispatch(removeTab(id));
  window.kenku.removeBrowserView(id);
  if (selectedId === id) {
    dispatch(selectTab(next));
  }
}

export function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** The open page showing this address, to switch to it rather than open another */
export function findOpenPage(pages: Tab[], url: string) {
  return pages.find((page) => page.url === url);
}
