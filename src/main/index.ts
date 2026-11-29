import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";

import {
  IpcChannels,
  type ImageFileInfo,
  type ListImagesOptions,
  type ListImagesResult,
  type OpenFileOptions,
  type ScanImagesOptions,
  type SplitImagesOptions,
  type SplitImagesResult,
  type Versions,
} from "@shared/ipc";
import { BrowserWindow, app, ipcMain, dialog, nativeImage, shell } from "electron";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"]);

/** Longest edge of generated thumbnails, in pixels. */
const THUMBNAIL_MAX_SIZE = 256;

interface ImageSource {
  filePath: string;
  relativeDir: string;
}

/** Expands a file/folder path into the image files it contains. */
const collectImageSources = async (sourcePath: string, recursive: boolean): Promise<ImageSource[]> => {
  const sourceStat = await stat(sourcePath);
  if (sourceStat.isFile()) {
    return IMAGE_EXTENSIONS.has(extname(sourcePath).toLowerCase())
      ? [{ filePath: sourcePath, relativeDir: "" }]
      : [];
  }
  if (!sourceStat.isDirectory()) return [];

  const sources: ImageSource[] = [];
  const walk = async (currentDir: string, relativeDir: string): Promise<void> => {
    const entries = await readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (recursive) await walk(fullPath, join(relativeDir, entry.name));
        continue;
      }
      if (IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
        sources.push({ filePath: fullPath, relativeDir });
      }
    }
  };
  await walk(sourcePath, "");
  return sources;
};

/** Flattens the given file/folder paths into image file paths in traversal order. */
const collectImageFilePaths = async (srcPaths: string[], recursive: boolean): Promise<string[]> => {
  const filePaths: string[] = [];
  for (const sourcePath of srcPaths) {
    const sources = await collectImageSources(sourcePath, recursive);
    for (const source of sources) filePaths.push(source.filePath);
  }
  return filePaths;
};

/** Extracts bits-per-pixel from PNG/JPEG headers; returns null when unknown. */
const readBitDepth = (buffer: Buffer): number | null => {
  // PNG: 8-byte signature, then the IHDR chunk (bit depth at 24, color type at 25).
  if (buffer.length >= 26 && buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
    const bitDepth = buffer[24];
    const channels = [1, 0, 3, 1, 2, 0, 4][buffer[25]] ?? 0;
    return channels > 0 ? bitDepth * channels : bitDepth;
  }

  // JPEG: walk the markers until a SOF segment, which carries precision and components.
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 10 <= buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        offset += 2;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return buffer[offset + 4] * buffer[offset + 9];
      }
      const length = buffer.readUInt16BE(offset + 2);
      if (length < 2) return null;
      offset += 2 + length;
    }
  }

  return null;
};

const createWindow = (): void => {
  const window = new BrowserWindow({
    width: 1280,
    height: 720,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      sandbox: true,
    },
  });

  // In development, electron-vite serves the renderer from its dev server.
  if (process.env["ELECTRON_RENDERER_URL"]) {
    void window.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    void window.loadFile(join(import.meta.dirname, "../renderer/index.html"));
  }
};

const registerIpcHandlers = (): void => {
  ipcMain.handle(IpcChannels.getVersions, (): Versions => ({
    electron: process.versions.electron ?? "unknown",
    chromium: process.versions.chrome ?? "unknown",
    node: process.versions.node,
  }));
  ipcMain.handle(IpcChannels.readImageFile, async (_event, filePath: string): Promise<ImageFileInfo> => {
    const buffer = await readFile(filePath);
    const image = nativeImage.createFromPath(filePath);
    if (image.isEmpty()) {
      throw new Error(`无法读取图片: ${filePath}`);
    }
    const { width, height } = image.getSize();
    return {
      dataUrl: image.toDataURL(),
      fileName: basename(filePath),
      width,
      height,
      size: buffer.length,
      bitDepth: readBitDepth(buffer),
    };
  });
  ipcMain.handle(IpcChannels.readImageThumbnail, async (_event, filePath: string): Promise<string> => {
    const image = nativeImage.createFromPath(filePath);
    if (image.isEmpty()) {
      throw new Error(`无法读取图片: ${filePath}`);
    }
    const { width, height } = image.getSize();
    const longestEdge = Math.max(width, height);
    if (longestEdge <= THUMBNAIL_MAX_SIZE) {
      return image.toDataURL();
    }
    const scale = THUMBNAIL_MAX_SIZE / longestEdge;
    return image
      .resize({
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
        quality: "good",
      })
      .toDataURL();
  });
  ipcMain.handle(IpcChannels.listImages, async (_event, options: ListImagesOptions): Promise<ListImagesResult> => {
    const allFiles = await collectImageFilePaths(options.srcPaths, options.isRecursive ?? true);
    const offset = Math.max(0, Math.floor(options.offset ?? 0));
    const limit = Math.max(1, Math.floor(options.limit ?? 24));
    return { total: allFiles.length, files: allFiles.slice(offset, offset + limit) };
  });
  ipcMain.handle(IpcChannels.splitImages, async (_event, options: SplitImagesOptions): Promise<SplitImagesResult> => {
    if (!options.outputDir) {
      throw new Error("未指定输出目录");
    }

    const rows = Math.max(1, Math.floor(options.splitRowNum));
    const cols = Math.max(1, Math.floor(options.splitColNum));
    const cellCount = rows * cols;
    const savedFiles: string[] = [];

    for (const sourcePath of options.srcPaths) {
      const sources = await collectImageSources(sourcePath, options.isRecursive ?? true);
      for (const { filePath, relativeDir } of sources) {
        const image = nativeImage.createFromPath(filePath);
        if (image.isEmpty()) continue;

        const { width, height } = image.getSize();
        const outputDir = join(options.outputDir, relativeDir);
        await mkdir(outputDir, { recursive: true });

        const originalExt = extname(filePath);
        const ext = originalExt.toLowerCase();
        const outputExt = ext === ".jpg" || ext === ".jpeg" ? ".jpg" : ".png";
        const fileName = basename(filePath, originalExt);

        let cellIndex = 0;
        for (let row = 0; row < rows; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            const left = Math.round((width * col) / cols);
            const right = Math.round((width * (col + 1)) / cols);
            const top = Math.round((height * row) / rows);
            const bottom = Math.round((height * (row + 1)) / rows);

            if (right > left && bottom > top) {
              const cropped = image.crop({ x: left, y: top, width: right - left, height: bottom - top });
              const buffer = outputExt === ".jpg" ? cropped.toJPEG(100) : cropped.toPNG();
              const suffix =
                options.suffixList.length > 0
                  ? options.suffixList[cellIndex % options.suffixList.length]
                  : cellCount > 1
                    ? `_${cellIndex}`
                    : "";
              const outputPath = join(outputDir, `${fileName}${suffix}${outputExt}`);
              await writeFile(outputPath, buffer);
              savedFiles.push(outputPath);
            }
            cellIndex += 1;
          }
        }
      }
    }

    return { savedFiles };
  });
  ipcMain.handle(IpcChannels.scanImages, async (_event, options: ScanImagesOptions): Promise<number> => {
    let count = 0;
    for (const sourcePath of options.srcPaths) {
      count += (await collectImageSources(sourcePath, options.isRecursive ?? true)).length;
    }
    return count;
  });
  ipcMain.handle(IpcChannels.openPath, async (_event, path: string): Promise<void> => {
    const error = await shell.openPath(path);
    if (error) throw new Error(error);
  });
  ipcMain.handle('dialog:openFile', async (_event, options: OpenFileOptions = {}) => {
      const { canceled, filePaths } = await dialog.showOpenDialog(options)
      if (!canceled) {
        return filePaths
      } else {
        return null
      }
    }
  )
};

void app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
