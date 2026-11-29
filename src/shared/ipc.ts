/**
 * The IPC contract between main and renderer.
 *
 * Channel names and payload types live here so that main, preload and
 * renderer all reference the exact same definitions.
 */
export const IpcChannels = {
  getVersions: "app:get-versions",
  readImageFile: "app:read-image-file",
  readImageThumbnail: "app:read-image-thumbnail",
  listImages: "app:list-images",
  splitImages: "app:split-images",
  scanImages: "app:scan-images",
  openPath: "app:open-path",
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
 * Options for splitting images and saving the pieces.
 */
export interface SplitImagesOptions {
  /** Image files and/or folders to split. */
  srcPaths: string[];
  outputDir: string;
  /** Output name suffixes in cell order (row-major); cycled when shorter than the cell count. */
  suffixList: string[];
  splitRowNum: number;
  splitColNum: number;
  /** Whether folders are walked recursively; defaults to true. */
  isRecursive?: boolean;
}

export interface SplitImagesResult {
  savedFiles: string[];
}

/**
 * Options for counting the images that a split run would process.
 */
export interface ScanImagesOptions {
  srcPaths: string[];
  isRecursive?: boolean;
}

/**
 * Options for listing the image files under the given paths page by page.
 */
export interface ListImagesOptions {
  srcPaths: string[];
  isRecursive?: boolean;
  /** Number of files to skip; defaults to 0. */
  offset?: number;
  /** Maximum number of files to return; defaults to 24. */
  limit?: number;
}

export interface ListImagesResult {
  /** Total number of image files found, ignoring offset/limit. */
  total: number;
  /** File paths on the requested page. */
  files: string[];
}

/**
 * The API exposed to the renderer on `window.api` via the preload bridge.
 */
export interface RendererApi {
  getVersions: () => Promise<Versions>;
  openFile: (options?: OpenFileOptions) => Promise<string[] | null>;
  readImageFile: (filePath: string) => Promise<ImageFileInfo>;
  /** Returns a downscaled data URL suitable for rendering thumbnails. */
  readImageThumbnail: (filePath: string) => Promise<string>;
  listImages: (options: ListImagesOptions) => Promise<ListImagesResult>;
  splitImages: (options: SplitImagesOptions) => Promise<SplitImagesResult>;
  scanImages: (options: ScanImagesOptions) => Promise<number>;
  openPath: (path: string) => Promise<void>;
}
