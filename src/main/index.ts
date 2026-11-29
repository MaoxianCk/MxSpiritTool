import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";

import { IpcChannels, type ImageFileInfo, type OpenFileOptions, type Versions } from "@shared/ipc";
import { BrowserWindow, app, ipcMain, dialog, nativeImage } from "electron";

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
    width: 960,
    height: 640,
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
