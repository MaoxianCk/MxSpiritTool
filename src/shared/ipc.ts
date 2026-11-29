/**
 * The IPC contract between main and renderer.
 *
 * Channel names and payload types live here so that main, preload and
 * renderer all reference the exact same definitions.
 */
export const IpcChannels = {
  getVersions: "app:get-versions",
  readImageFile: "app:read-image-file",
} as const;

export interface Versions {
  electron: string;
  chromium: string;
  node: string;
}

/**
 * Options accepted by the open-file dialog.
 */
export interface OpenFileFilter {
  name: string;
  extensions: string[];
}

export type OpenFileProperty =
  | "openFile"
  | "openDirectory"
  | "multiSelections"
  | "showHiddenFiles"
  | "createDirectory"
  | "promptToCreate"
  | "noResolveAliases"
  | "treatPackageAsDirectory"
  | "dontAddToRecent";

export interface OpenFileOptions {
  filters?: OpenFileFilter[];
  properties?: OpenFileProperty[];
}

/**
 * Image payload returned by `readImageFile` for previewing a local file.
 */
export interface ImageFileInfo {
  /** Data URL (image/png) that can be used directly as an `<img>` source. */
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  /** File size in bytes. */
  size: number;
  /** Bits per pixel parsed from the original file header, when supported. */
  bitDepth: number | null;
}

/**
 * The API exposed to the renderer on `window.api` via the preload bridge.
 */
export interface RendererApi {
  getVersions: () => Promise<Versions>;
  openFile: (options?: OpenFileOptions) => Promise<string[] | null>;
  readImageFile: (filePath: string) => Promise<ImageFileInfo>;
}
