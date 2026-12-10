import { v4 as uuid } from "uuid";

import { cleanFileName, encodeFilePath } from "../../renderer/common/drop";

export interface AudioFile {
  id: string;
  url: string;
  title: string;
}

export type Directory = {
  path: string;
  name: string;
  audioFiles: AudioFile[];
};

export type Directories = Record<string, Directory>;

const supportedExtensions = [
  "mp3",
  "wav",
  "flac",
  "ogg",
  "oga",
  "opus",
  "m4a",
  "mp4",
  "aac",
  "webm",
  "weba",
  "3gp",
  "mpeg",
];

// MIME types reported by the OS are inconsistent (e.g. m4a is "audio/x-m4a"
// on macOS and often empty on Linux), so fall back to the file extension
export function isAudioFile(file: { name: string; type: string }) {
  if (file.type.startsWith("audio/")) {
    return true;
  }
  const extension = file.name.split(".").pop()?.toLowerCase();
  return extension !== undefined && supportedExtensions.includes(extension);
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function compareNames(a: string, b: string) {
  return collator.compare(a, b);
}

function toAudioFile(path: string, name: string): AudioFile {
  return {
    id: uuid(),
    url: encodeFilePath(path),
    title: cleanFileName(name),
  };
}

/** Convert files from an <input type="file"> into audio files sorted by path */
export function getAudioFilesFromFileList(
  fileList: FileList | File[],
): AudioFile[] {
  return Array.from(fileList)
    .filter(isAudioFile)
    .map((file) => ({
      file,
      sortKey: file.webkitRelativePath || file.name,
    }))
    .sort((a, b) => compareNames(a.sortKey, b.sortKey))
    .map(({ file }) =>
      toAudioFile(window.player.getPathForFile(file), file.name),
    )
    .filter((file) => file.url !== encodeFilePath(""));
}

function isFileSystemFileEntry(
  entry: FileSystemEntry,
): entry is FileSystemFileEntry {
  return entry.isFile;
}

function isFileSystemDirectoryEntry(
  entry: FileSystemEntry,
): entry is FileSystemDirectoryEntry {
  return entry.isDirectory;
}

async function getFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });
}

async function getEntries(
  entry: FileSystemDirectoryEntry,
): Promise<FileSystemEntry[]> {
  const reader = entry.createReader();
  const entries: FileSystemEntry[] = [];
  // readEntries returns results in batches (100 in Chromium) so keep reading
  // until an empty batch signals the end of the directory
  while (true) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
    if (batch.length === 0) {
      break;
    }
    entries.push(...batch);
  }
  return entries;
}

type DroppedRoot = {
  entry: FileSystemEntry;
  // Absolute path on disk of the dropped item
  path: string;
};

/**
 * Get the absolute path for an entry inside a dropped item.
 * Files read through a FileSystemEntry aren't always backed by a native path
 * so build it from the dropped item's path instead.
 */
function resolveEntryPath(root: DroppedRoot, entry: FileSystemEntry) {
  if (!root.path) {
    return "";
  }
  const separator = root.path.includes("\\") ? "\\" : "/";
  const relative = entry.fullPath
    .slice(root.entry.fullPath.length)
    .split("/")
    .filter(Boolean);
  return [root.path, ...relative].join(separator);
}

async function addEntries(
  root: DroppedRoot,
  entries: FileSystemEntry[],
  directory: Directory,
  directories: Directories,
) {
  const sorted = [...entries].sort((a, b) => compareNames(a.name, b.name));
  for (const entry of sorted) {
    if (isFileSystemFileEntry(entry)) {
      const file = await getFile(entry);
      if (!isAudioFile(file)) {
        continue;
      }
      const path =
        window.player.getPathForFile(file) || resolveEntryPath(root, entry);
      if (path) {
        directory.audioFiles.push(toAudioFile(path, file.name));
      }
    } else if (isFileSystemDirectoryEntry(entry)) {
      const child: Directory = {
        path: entry.fullPath,
        name: entry.name,
        audioFiles: [],
      };
      directories[child.path] = child;
      await addEntries(root, await getEntries(entry), child, directories);
    }
  }
}

/**
 * Read every audio file in a drop event, including files inside dropped
 * folders. Directories are keyed by path with loose files under "/".
 */
export async function getDroppedDirectories(
  dataTransfer: DataTransfer,
): Promise<Directories> {
  // DataTransfer is cleared once the event handler yields so read
  // everything we need synchronously before awaiting
  const roots: DroppedRoot[] = [];
  for (const item of Array.from(dataTransfer.items)) {
    if (item.kind !== "file") {
      continue;
    }
    const entry = item.webkitGetAsEntry();
    if (!entry) {
      continue;
    }
    const file = item.getAsFile();
    const path = file ? window.player.getPathForFile(file) : "";
    roots.push({ entry, path });
  }

  const rootDirectory: Directory = { path: "/", name: "root", audioFiles: [] };
  const directories: Directories = { "/": rootDirectory };
  roots.sort((a, b) => compareNames(a.entry.name, b.entry.name));
  for (const root of roots) {
    await addEntries(root, [root.entry], rootDirectory, directories);
  }
  return directories;
}

/** Read every audio file in a drop event as a flat list */
export async function getDroppedAudioFiles(
  dataTransfer: DataTransfer,
): Promise<AudioFile[]> {
  const directories = await getDroppedDirectories(dataTransfer);
  return Object.values(directories).flatMap(
    (directory) => directory.audioFiles,
  );
}
