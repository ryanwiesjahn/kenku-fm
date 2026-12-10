import { useState } from "react";

import { Directories, getDroppedDirectories } from "./audioFiles";

export type { AudioFile, Directory, Directories } from "./audioFiles";

export function useFolderDrop(onDrop: (directories: Directories) => void) {
  const [dragging, setDragging] = useState(false);
  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  }

  async function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    try {
      const directories = await getDroppedDirectories(event.dataTransfer);
      onDrop(directories);
    } catch (error) {
      console.error("Unable to read dropped files", error);
    }
  }

  const containerListeners = {
    onDragEnter: handleDragEnter,
  };
  const overlayListeners = {
    onDragLeave: handleDragLeave,
    onDragOver: handleDragOver,
    onDrop: handleDrop,
  };

  return { dragging, containerListeners, overlayListeners };
}
