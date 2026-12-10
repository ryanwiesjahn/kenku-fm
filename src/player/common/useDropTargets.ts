import React, { useState } from "react";

import { Directories, getDroppedDirectories } from "./audioFiles";

function hasFiles(event: React.DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/** The `data-drop-target` of the element under the pointer, or null for the page */
function targetOf(event: React.DragEvent): string | null {
  const element = (event.target as HTMLElement | null)?.closest?.(
    "[data-drop-target]",
  );
  return element?.getAttribute("data-drop-target") ?? null;
}

/**
 * Files dropped on a page, and where on it. Mark the parts that take a drop
 * of their own with `data-drop-target="<id>"`; anywhere else is the page.
 * `over` is undefined while nothing is being dragged, null over the page,
 * or the id under the pointer.
 */
export function useDropTargets(
  onDrop: (directories: Directories, target: string | null) => void,
) {
  const [over, setOver] = useState<string | null | undefined>(undefined);

  const handlers = {
    onDragOver(event: React.DragEvent<HTMLElement>) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      setOver(targetOf(event));
    },
    onDragLeave(event: React.DragEvent<HTMLElement>) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        setOver(undefined);
      }
    },
    async onDrop(event: React.DragEvent<HTMLElement>) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      const target = targetOf(event);
      setOver(undefined);
      try {
        onDrop(await getDroppedDirectories(event.dataTransfer), target);
      } catch (error) {
        console.error("Unable to read dropped files", error);
      }
    },
  };

  return { over, handlers };
}
