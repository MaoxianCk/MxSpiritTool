import { Button, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";

import type { ImageFileInfo } from "@shared/ipc";

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.25;

const clampZoom = (value: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

const GRID_COLOR = "#00ddffff";

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    width: "100%",
    maxWidth: "100%",
    height: "100%",
    minWidth: 0,
    minHeight: 0,
  },
  viewport: {
    flex: 1,
    minWidth: 0,
    maxWidth: "100%",
    minHeight: 0,
    display: "flex",
    overflow: "auto",
    padding: "8px",
    userSelect: "none",
  },
  pannable: {
    cursor: "grab",
  },
  dragging: {
    cursor: "grabbing",
  },
  figure: {
    position: "relative",
    flexShrink: 0,
    margin: "auto",
    lineHeight: 0,
  },
  // Checkerboard sits behind the image so transparent PNG areas are visible.
  image: {
    display: "block",
    height: "auto",
    userSelect: "none",
    backgroundColor: tokens.colorNeutralBackground1,
    backgroundImage: `linear-gradient(45deg, ${tokens.colorNeutralBackground3} 25%, transparent 25%, transparent 75%, ${tokens.colorNeutralBackground3} 75%), linear-gradient(45deg, ${tokens.colorNeutralBackground3} 25%, transparent 25%, transparent 75%, ${tokens.colorNeutralBackground3} 75%)`,
    backgroundSize: "16px 16px",
    backgroundPosition: "0 0, 8px 8px",
  },
  grid: {
    position: "absolute",
    inset: 0,
    overflow: "visible",
    pointerEvents: "none",
  },
  toolbar: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: "2px",
  },
  backButton: {
    marginRight: "auto",
  },
  zoomButton: {
    minWidth: "auto",
    paddingInline: "6px",
  },
  info: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: "16px",
    rowGap: "4px",
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    fontVariantNumeric: "tabular-nums",
  },
  fileName: {
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  placeholder: {
    margin: "auto",
    color: tokens.colorNeutralForeground3,
  },
});

const formatSize = (bytes: number): string => {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${index === 0 ? value : value.toFixed(1)} ${units[index]}`;
};

/** Turns IPC error text such as "Error invoking remote method '…': Error: …" into a short message. */
const formatLoadError = (error: unknown): string => {
  const raw = error instanceof Error ? error.message : String(error);
  const short = raw.replace(/^Error invoking remote method '[^']*':\s*(?:Error:\s*)?/, "").trim();
  return short || "图片加载失败";
};

export interface MxImageProps {
  className?: string;
  style?: CSSProperties;
  filePath?: string;
  row: number;
  col: number;
  autoSplit: boolean;
  /** 提供后会在工具栏左侧显示「返回」按钮。 */
  onBack?: () => void;
}

export const MxImage = ({ className, style, filePath, row, col, autoSplit, onBack }: MxImageProps) => {
  const styles = useStyles();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [result, setResult] = useState<{
    filePath: string | null;
    info: ImageFileInfo | null;
    error: string | null;
  }>({ filePath: null, info: null, error: null });
  const [zoomState, setZoomState] = useState<{ filePath: string | null; zoom: number }>({
    filePath: null,
    zoom: 1,
  });
  const [dragging, setDragging] = useState(false);
  const pendingScrollRef = useRef<{ left: number; top: number } | null>(null);
  const dragRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);

  // Stale results (from a previous filePath) are treated as still loading.
  const current = result.filePath === filePath ? result : null;
  const info = current?.info ?? null;
  const message = !filePath ? "未选择图片" : current ? current.error : "加载中…";

  const rows = Math.max(1, Math.floor(row));
  const cols = Math.max(1, Math.floor(col));
  const zoom = zoomState.filePath === filePath ? zoomState.zoom : 1;

  const setZoom = (next: number) => {
    setZoomState({ filePath: filePath ?? null, zoom: clampZoom(next) });
  };

  useEffect(() => {
    if (!filePath) return;

    let cancelled = false;
    window.api.readImageFile(filePath).then(
      (loaded) => {
        if (!cancelled) setResult({ filePath, info: loaded, error: null });
      },
      (err: unknown) => {
        if (!cancelled) {
          setResult({
            filePath,
            info: null,
            error: formatLoadError(err),
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [filePath]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setViewportWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Wheel zooms around the cursor; left-button drag pans the viewport.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element || !info) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      const nextZoom = clampZoom(zoom * factor);
      if (nextZoom === zoom) return;

      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const ratio = nextZoom / zoom;
      pendingScrollRef.current = {
        left: (element.scrollLeft + x) * ratio - x,
        top: (element.scrollTop + y) * ratio - y,
      };
      setZoomState({ filePath: filePath ?? null, zoom: nextZoom });
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [info, filePath, zoom]);

  // Apply the cursor-anchored scroll position once the new size has rendered.
  useLayoutEffect(() => {
    const element = viewportRef.current;
    const pending = pendingScrollRef.current;
    if (!element || !pending) return;
    element.scrollLeft = pending.left;
    element.scrollTop = pending.top;
    pendingScrollRef.current = null;
  });

  useEffect(() => {
    if (!dragging) return;

    const onMouseMove = (event: MouseEvent) => {
      const element = viewportRef.current;
      const start = dragRef.current;
      if (!element || !start) return;
      element.scrollLeft = start.scrollLeft - (event.clientX - start.x);
      element.scrollTop = start.scrollTop - (event.clientY - start.y);
    };
    const onMouseUp = () => {
      dragRef.current = null;
      setDragging(false);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [dragging]);

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    const element = viewportRef.current;
    if (event.button !== 0 || !info || !element) return;
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
    };
    setDragging(true);
  };

  const fitScale = info && info.width > 0 && viewportWidth > 0 ? Math.min(1, viewportWidth / info.width) : 1;
  const displayWidth = info ? Math.max(1, Math.round(info.width * fitScale * zoom)) : 0;
  const unevenSplit = info ? info.width % cols !== 0 || info.height % rows !== 0 : false;

  return (
    <div className={mergeClasses(styles.root, className)} style={style}>
      {(info || onBack) && (
        <div className={styles.toolbar}>
          {onBack && (
            <Button
              className={mergeClasses(styles.zoomButton, styles.backButton)}
              appearance="subtle"
              size="small"
              onClick={onBack}
            >
              返回
            </Button>
          )}
          {info && (
            <>
              <Button
                className={styles.zoomButton}
                appearance="subtle"
                size="small"
                title="适应窗口"
                onClick={() => setZoom(1)}
              >
                适应窗口
              </Button>
              <Button
                className={styles.zoomButton}
                appearance="subtle"
                size="small"
                title="缩小"
                onClick={() => setZoom(zoom / ZOOM_STEP)}
              >
                −
              </Button>
              <Button
                className={styles.zoomButton}
                appearance="subtle"
                size="small"
                title="重置为适应窗口"
                onClick={() => setZoom(1)}
              >
                {Math.round(zoom * 100)}%
              </Button>
              <Button
                className={styles.zoomButton}
                appearance="subtle"
                size="small"
                title="放大"
                onClick={() => setZoom(zoom * ZOOM_STEP)}
              >
                +
              </Button>
            </>
          )}
        </div>
      )}
      <div
        className={mergeClasses(
          styles.viewport,
          info ? styles.pannable : undefined,
          dragging ? styles.dragging : undefined,
        )}
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onDoubleClick={() => {
          if (info) setZoom(1);
        }}
      >
        {info ? (
          <div className={styles.figure}>
            <img
              className={styles.image}
              style={{ width: `${displayWidth}px` }}
              src={info.dataUrl}
              alt={info.fileName}
              draggable={false}
            />
            {autoSplit && (
              <svg className={styles.grid} width="100%" height="100%" aria-hidden>
                <rect
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  fill="none"
                  stroke={GRID_COLOR}
                  strokeWidth="1"
                />
                {Array.from({ length: cols - 1 }, (_, index) => {
                  const x = `${((index + 1) / cols) * 100}%`;
                  return (
                    <line
                      key={`col-${index}`}
                      x1={x}
                      y1="0"
                      x2={x}
                      y2="100%"
                      stroke={GRID_COLOR}
                      strokeWidth="1"
                    />
                  );
                })}
                {Array.from({ length: rows - 1 }, (_, index) => {
                  const y = `${((index + 1) / rows) * 100}%`;
                  return (
                    <line
                      key={`row-${index}`}
                      x1="0"
                      y1={y}
                      x2="100%"
                      y2={y}
                      stroke={GRID_COLOR}
                      strokeWidth="1"
                    />
                  );
                })}
              </svg>
            )}
          </div>
        ) : (
          <span className={styles.placeholder}>{message}</span>
        )}
      </div>

      {info && (
        <div className={styles.info}>
          <span>
            分辨率 {info.width} × {info.height}
          </span>
          <span title={unevenSplit ? "宽或高不能整除行列数，各格尺寸会有 1px 差异" : undefined}>
            切分后 {Math.floor(info.width / cols)} × {Math.floor(info.height / rows)}
            {unevenSplit ? "（不能整除，尺寸不均）" : ""}
          </span>
          <span>位图深度 {info.bitDepth === null ? "未知" : `${info.bitDepth} 位`}</span>
          <span>大小 {formatSize(info.size)}</span>
          <span className={styles.fileName} title={info.fileName}>
            文件名 {info.fileName}
          </span>
        </div>
      )}
    </div>
  );
};