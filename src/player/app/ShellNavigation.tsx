import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Keeps the shell sidebar and this view's pages in step: the sidebar asks for
 * a page, and every page change is reported back so the sidebar marks it.
 */
export function ShellNavigation(): null {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.player.on("PLAYER_NAVIGATE", (args) => {
      const path = args[0];
      if (typeof path === "string") navigate(path);
    });
    return () => window.player.removeAllListeners("PLAYER_NAVIGATE");
  }, [navigate]);

  useEffect(() => {
    window.player.setLocation(location.pathname);
  }, [location.pathname]);

  return null;
}
