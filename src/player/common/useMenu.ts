import React, { useCallback, useMemo, useState } from "react";

import { MenuProps } from "@mui/material/Menu";

type Anchor =
  | { type: "element"; element: HTMLElement }
  | { type: "point"; top: number; left: number };

/**
 * One menu that opens from its "more" button or from a right-click on the
 * thing it belongs to. Spread `menuProps` on the MUI Menu, `onContextMenu`
 * on the row, and call `openFrom` from the button.
 */
export function useMenu() {
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const openFrom = useCallback((element: HTMLElement) => {
    setAnchor({ type: "element", element });
  }, []);

  const onContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setAnchor({ type: "point", top: event.clientY, left: event.clientX });
  }, []);

  const close = useCallback(() => setAnchor(null), []);

  const menuProps = useMemo(
    (): Pick<
      MenuProps,
      "open" | "onClose" | "anchorEl" | "anchorReference" | "anchorPosition"
    > =>
      anchor?.type === "point"
        ? {
            open: true,
            onClose: close,
            anchorReference: "anchorPosition",
            anchorPosition: { top: anchor.top, left: anchor.left },
          }
        : {
            open: Boolean(anchor),
            onClose: close,
            anchorEl: anchor?.type === "element" ? anchor.element : null,
          },
    [anchor, close],
  );

  return { open: Boolean(anchor), openFrom, onContextMenu, close, menuProps };
}

export type MenuController = ReturnType<typeof useMenu>;
