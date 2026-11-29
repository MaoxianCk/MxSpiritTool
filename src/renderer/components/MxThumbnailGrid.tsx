import { Button, Spinner, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { useEffect, useState, type CSSProperties } from "react";

/** Number of thumbnails rendered per page, to keep memory usage bounded. */
const PAGE_SIZE = 24;

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    width: "100%",
    maxWidth: "100%",
    height: "100%",
    minWidth: 0,
    minHeight: 0,
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    flexShrink: 0,
  },
  statusText: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    fontVariantNumeric: "tabular-nums",
  },
  grid: {
    flex: 1,
    minHeight: 0,
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
    gap: "8px",
    alignContent: "start",
    overflowY: "auto",
  },
  item: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    minWidth: 0,
    padding: "4px",
    cursor: "pointer",
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorNeutralBackground1,
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground2,
    },
  },
  imageBox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "120px",
    overflow: "hidden",
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  thumbnail: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
  },
  caption: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  placeholder: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  center: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: tokens.colorNeutralForeground3,
  },
});

const getFileName = (filePath: string): string => {
  const index = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return index >= 0 ? filePath.slice(index + 1) : filePath;
};

const ThumbnailItem = ({ filePath, onSelect }: { filePath: string; onSelect?: (filePath: string) => void }) => {
  const styles = useStyles();
  // 只记录已完成的加载结果；与当前 filePath 不一致时视为仍在加载。
  const [loaded, setLoaded] = useState<{ filePath: string; src: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    window.api.readImageThumbnail(filePath).then(
      (dataUrl) => {
        if (!cancelled) setLoaded({ filePath, src: dataUrl });
      },
      () => {
        if (!cancelled) setLoaded({ filePath, src: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [filePath]);

  const current = loaded?.filePath === filePath ? loaded : null;
  const src = current?.src ?? null;

  const fileName = getFileName(filePath);
  return (
    <div className={styles.item} title={filePath} onClick={() => onSelect?.(filePath)}>
      <div className={styles.imageBox}>
        {src ? (
          <img className={styles.thumbnail} src={src} alt={fileName} draggable={false} />
        ) : (
          <span className={styles.placeholder}>{current ? "加载失败" : "加载中…"}</span>
        )}
      </div>
      <span className={styles.caption} title={fileName}>
        {fileName}
      </span>
    </div>
  );
};

export interface MxThumbnailGridProps {
  className?: string;
  style?: CSSProperties;
  srcPaths: string[];
  /** 点击缩略图时回调，用于打开该图片的详情预览。 */
  onSelect?: (filePath: string) => void;
}

export const MxThumbnailGrid = ({ className, style, srcPaths, onSelect }: MxThumbnailGridProps) => {
  const styles = useStyles();
  const [page, setPage] = useState(0);
  // 记录请求结果及其对应的路径/页码；与当前请求不一致时视为加载中。
  const [result, setResult] = useState<{
    key: string;
    total: number;
    files: string[];
    error: string | null;
  } | null>(null);

  const requestKey = `${srcPaths.join("|")}::${page}`;

  useEffect(() => {
    // 无路径时由渲染分支直接展示占位，无需请求。
    if (srcPaths.length === 0) return;

    let cancelled = false;
    const key = `${srcPaths.join("|")}::${page}`;
    window.api.listImages({ srcPaths, offset: page * PAGE_SIZE, limit: PAGE_SIZE }).then(
      (data) => {
        if (cancelled) return;
        setResult({ key, total: data.total, files: data.files, error: null });
        // 文件数量变少导致当前页越界时，回退到最后一页。
        if (data.files.length === 0 && page > 0 && data.total > 0) {
          setPage(Math.max(0, Math.ceil(data.total / PAGE_SIZE) - 1));
        }
      },
      (err: unknown) => {
        if (cancelled) return;
        setResult({
          key,
          total: 0,
          files: [],
          error: err instanceof Error ? err.message : String(err),
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [srcPaths, page]);

  if (srcPaths.length === 0) {
    return (
      <div className={mergeClasses(styles.root, className)} style={style}>
        <div className={styles.center}>先选择文件/文件夹</div>
      </div>
    );
  }

  const current = result?.key === requestKey ? result : null;
  const loading = current === null;
  const total = current?.total ?? 0;
  const files = current?.files ?? [];
  const error = current?.error ?? null;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className={mergeClasses(styles.root, className)} style={style}>
      <div className={styles.toolbar}>
        <Button
          size="small"
          appearance="secondary"
          disabled={loading || page === 0}
          onClick={() => setPage((prev) => Math.max(0, prev - 1))}
        >
          上一页
        </Button>
        <span className={styles.statusText}>
          第 {page + 1} / {pageCount} 页
        </span>
        <Button
          size="small"
          appearance="secondary"
          disabled={loading || page + 1 >= pageCount}
          onClick={() => setPage((prev) => prev + 1)}
        >
          下一页
        </Button>
        <span className={styles.statusText}>共 {total} 张图片</span>
        {loading && <Spinner size="tiny" />}
      </div>
      {error ? (
        <div className={styles.center}>{error}</div>
      ) : files.length === 0 ? (
        <div className={styles.center}>{loading ? "正在加载…" : "当前文件夹没有图片"}</div>
      ) : (
        <div className={styles.grid}>
          {files.map((filePath) => (
            <ThumbnailItem key={filePath} filePath={filePath} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  );
};