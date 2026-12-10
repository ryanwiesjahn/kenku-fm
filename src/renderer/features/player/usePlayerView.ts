import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RootState } from "../../app/store";
import { getBounds } from "../tabs/getBounds";
import { selectTab } from "../tabs/tabsSlice";
import { enableRemote, setPlayerId, setPlayerPath } from "./playerSlice";

/** Creates the player view once, and follows its remote and its current page */
export function usePlayerView() {
  const dispatch = useDispatch();
  const tab = useSelector((state: RootState) => state.player.tab);

  useEffect(() => {
    if (tab.id !== -1) return;
    const bounds = getBounds();
    window.kenku
      .createBrowserView(
        tab.url,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
        tab.preload,
      )
      .then((id) => {
        window.kenku.playerRegisterView(id);
        dispatch(setPlayerId(id));
        dispatch(selectTab(id));
      });
  }, [tab.id]);

  useEffect(() => {
    window.kenku.on("PLAYER_REMOTE_ENABLED", (args) => {
      dispatch(enableRemote(args[0]));
    });
    window.kenku.on("PLAYER_LOCATION", (args) => {
      if (typeof args[0] === "string") dispatch(setPlayerPath(args[0]));
    });
    return () => {
      window.kenku.removeAllListeners("PLAYER_REMOTE_ENABLED");
      window.kenku.removeAllListeners("PLAYER_LOCATION");
    };
  }, []);
}
