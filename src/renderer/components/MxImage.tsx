import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { useEffect, useState, type CSSProperties } from "react";

import type { ImageFileInfo } from "@shared/ipc";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    height: "100%",
    minHeight: 0,
  },
  viewport: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    overflow: "auto",
    padding: "8px",
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusMedium,
  },
  figure: {
    position: "relative",
    display: "inline-block",
    maxWidth: "100%",
    lineHeight: 0,
  },
  image: {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    userSelect: "none",
  },
  grid: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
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

export interface MxImageProps {
  className?: string;
  style?: CSSProperties;
  filePath?: string;
  row: number;
  col: number;
  autoSplit: boolean;
}

export const MxImage = ({ className, style, filePath, row, col, autoSplit }: MxImageProps) => {
  const styles = useStyles();
  const [result, setResult] = useState<{
    filePath: string | null;
    info: ImageFileInfo | null;
    error: string | null;
  }>({ filePath: null, info: null, error: null });

  const rows = Math.max(1, Math.floor(row));
  const cols = Math.max(1, Math.floor(col));

  useEffect(() => {
    if (!filePath) return;

    let cancelled = false;
    window.api.readImageFile(filePath).then(
      (info) => {
        if (!cancelled) setResult({ filePath, info, error: null });
      },
      (err: unknown) => {
        if (!cancelled) {
          setResult({
            filePath,
            info: null,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [filePath]);

  // Stale results (from a previous filePath) are treated as still loading.
  const current = result.filePath === filePath ? result : null;
  const info = current?.info ?? null;
  const message = !filePath ? "未选择图片" : current ? current.error : "加载中…";

  return (
    <div className={mergeClasses(styles.root, className)} style={style}>
      <div className={styles.viewport}>
        {info ? (
          <div className={styles.figure}>
            <img className={styles.image} src={info.dataUrl} alt={info.fileName} />
            {autoSplit && (rows > 1 || cols > 1) && (
              <svg className={styles.grid} width="100%" height="100%" aria-hidden>
                {Array.from({ length: cols - 1 }, (_, index) => {
                  const x = `${((index + 1) / cols) * 100}%`;
                  return (
                    <line
                      key={`col-${index}`}
                      x1={x}
                      y1="0"
                      x2={x}
                      y2="100%"
                      stroke={tokens.colorPaletteRedForeground1}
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
                      stroke={tokens.colorPaletteRedForeground1}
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