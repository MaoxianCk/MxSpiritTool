import {
  Badge,
  Button,
  Card,
  CardFooter,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  InfoLabel,
  Input,
  Label,
  List,
  ListItem,
  makeStyles,
  Tooltip,
  tokens
} from "@fluentui/react-components";
import {
  ArrowDownRegular,
  ArrowUpRegular,
  DesktopRegular,
  PeopleRegular,
  ShieldCheckmarkRegular,
  TimerRegular,
} from "@fluentui/react-icons";
import { useEffect, useState, type ReactElement } from "react";
import { MxNumberInput } from "../components/MxNumberInput";
import { MxImage } from "../components/MxImage";
import { MxThumbnailGrid } from "../components/MxThumbnailGrid";
import { splitImageAndSave, splitOutputSuffix } from "../utils";


const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
  },
  title: {
    margin: 0,
  },
  pathList: {
    maxHeight: "64px",
    overflowY: "auto",
  },
  pathText: {
    flex: 1,
    minWidth: 0,
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fileItem: {
    cursor: "pointer",
  },
  selectedFileItem: {
    cursor: "pointer",
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusSmall,
  },
  metaText: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  paramRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginTop: "10px",
  },
  paramRowItem: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: "5px",
  },
  numInput: {
    width: "64px",
  },
  paramCard: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    overflow: "hidden",
  },
  paramsScroll: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    overflowY: "auto",
  },
  footer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    flexShrink: 0,
    gap: "6px",
  },
  hint: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
});

const openFileFilters = [
  {
    name: "Image",
    extensions: ["png", "jpg", "jpeg"],
  },
  {
    name: "All Files",
    extensions: ["*"],
  },
];

interface SplitOptions {
  // 文件夹参数
  isRecursive: boolean;
  isFilterByFilenameRegex: boolean;
  includeFilepathRegex: string;
  isExcludeByFilenameRegex: boolean;
  excludeFilepathRegex: string;
  // 切分参数
  // 自动切分
  splitAuto: boolean;
  splitRowNum: number;
  splitColNum: number;

  // 输出参数
  // 是否在输出的文件名后添加后缀
  outputAddSuffix: boolean;
  // 输出的文件名后缀（若有多个，以英文逗号 ","分隔，如 "_1,_2,_3" 表示输出 "image_1.png", "image_2.png", "image_3.png" 等文件）
  // 多个后缀根据切分的行数和列数个数循环添加，所以应与 row * col 相同
  outputSuffix: string;
}

const defaultOptions: SplitOptions = {
  isRecursive: true,
  isFilterByFilenameRegex: false,
  includeFilepathRegex: "",
  isExcludeByFilenameRegex: false,
  excludeFilepathRegex: "",
  splitAuto: true,
  splitRowNum: 1,
  splitColNum: 1,
  outputAddSuffix: false,
  outputSuffix: "",
};

const STORAGE_KEY = "split-spirit:last-parameters";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === "boolean" ? value : fallback;

const readString = (value: unknown, fallback: string): string =>
  typeof value === "string" ? value : fallback;

const readNumber = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/** 读取上次保存的参数，缺失或损坏时回退到默认值。 */
const loadStoredParameters = (): {
  options: SplitOptions;
  outputDir: string;
  filepaths: string[];
  isFolder: boolean;
  previewImgPath: string;
} => {
  const fallback = { options: defaultOptions, outputDir: "", filepaths: [], isFolder: false, previewImgPath: "" };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return fallback;
    const stored = isRecord(parsed.options) ? parsed.options : {};
    const filepaths = Array.isArray(parsed.filepaths)
      ? parsed.filepaths.filter((item): item is string => typeof item === "string")
      : [];
    const isFolder = readBoolean(parsed.isFolder, false) && filepaths.length > 0;
    const previewImgPath = readString(parsed.previewImgPath, "");
    return {
      options: {
        isRecursive: readBoolean(stored.isRecursive, defaultOptions.isRecursive),
        isFilterByFilenameRegex: readBoolean(stored.isFilterByFilenameRegex, defaultOptions.isFilterByFilenameRegex),
        includeFilepathRegex: readString(stored.includeFilepathRegex, defaultOptions.includeFilepathRegex),
        isExcludeByFilenameRegex: readBoolean(stored.isExcludeByFilenameRegex, defaultOptions.isExcludeByFilenameRegex),
        excludeFilepathRegex: readString(stored.excludeFilepathRegex, defaultOptions.excludeFilepathRegex),
        splitAuto: readBoolean(stored.splitAuto, defaultOptions.splitAuto),
        splitRowNum: readNumber(stored.splitRowNum, defaultOptions.splitRowNum),
        splitColNum: readNumber(stored.splitColNum, defaultOptions.splitColNum),
        outputAddSuffix: readBoolean(stored.outputAddSuffix, defaultOptions.outputAddSuffix),
        outputSuffix: readString(stored.outputSuffix, defaultOptions.outputSuffix),
      },
      outputDir: readString(parsed.outputDir, ""),
      filepaths,
      isFolder,
      previewImgPath: previewImgPath !== "" ? previewImgPath : isFolder ? "" : (filepaths[0] ?? ""),
    };
  } catch {
    return fallback;
  }
};

const normalizePath = (path: string): string =>
  path.replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();

const isSameOrInside = (child: string, parent: string): boolean => {
  const normalizedChild = normalizePath(child);
  const normalizedParent = normalizePath(parent);
  return (
    normalizedChild === normalizedParent || normalizedChild.startsWith(`${normalizedParent}\\`)
  );
};

const getDirectory = (filePath: string): string => {
  const index = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return index >= 0 ? filePath.slice(0, index) : "";
};

const formatError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const renderPreviewSuffix = (suffix: string, splitAuto: boolean, splitRowNum: number, splitColNum: number) => {

  let splitSuffix = splitOutputSuffix(suffix);
  if (!splitAuto) {
    splitSuffix = []
  }
  // 按 row 行 col 列 分组
  const arr = splitSuffix.reduce((acc, cur, i) => {
    if (i % splitColNum === 0) {
      acc.push([])
    }
    acc[acc.length - 1].push(cur)
    return acc
  }, [] as string[][])
  return (
    arr.map((row, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "5px" }}>
        {row.map((cur) => (
          <span key={cur} style={{ backgroundColor: tokens.colorBrandForegroundInverted, marginRight: "5px", padding: "3px 5px", borderRadius: "4px", color: tokens.colorNeutralStencil2 }}>
            {cur}
          </span>
        ))}
      </div>
    ))
  )
}

export const SplitSpirit = () => {
  const styles = useStyles();

  const [initialParameters] = useState(loadStoredParameters);
  const [outputDir, setOutputDir] = useState<string>(initialParameters.outputDir);
  const [filepaths, setFilepaths] = useState<string[]>(initialParameters.filepaths);
  const [previewImgPath, setPreviewImgPath] = useState<string>(initialParameters.previewImgPath);
  // 文件夹模式下点击缩略图后打开的图片详情预览。
  const [folderPreviewImgPath, setFolderPreviewImgPath] = useState<string>("");
  const [isFolder, setIsFolder] = useState(initialParameters.isFolder);
  const [imageCount, setImageCount] = useState(initialParameters.isFolder ? 0 : initialParameters.filepaths.length);
  const [scanning, setScanning] = useState(initialParameters.isFolder && initialParameters.filepaths.length > 0);
  const [splitting, setSplitting] = useState(false);
  const [splitResult, setSplitResult] = useState<{ intent: "success" | "error"; message: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [options, setOptions] = useState<SplitOptions>(initialParameters.options);

  // 参数变化时写入本地存储，下次打开自动恢复。
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ options, outputDir, filepaths, isFolder, previewImgPath }),
    );
  }, [options, outputDir, filepaths, isFolder, previewImgPath]);

  // 恢复的源路径为文件夹时，重新统计图片数量。
  useEffect(() => {
    if (!initialParameters.isFolder || initialParameters.filepaths.length === 0) return;

    let cancelled = false;
    window.api.scanImages({ srcPaths: initialParameters.filepaths }).then(
      (count) => {
        if (!cancelled) {
          setImageCount(count);
          setScanning(false);
        }
      },
      () => {
        if (!cancelled) {
          setImageCount(0);
          setScanning(false);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [initialParameters]);

  const handleChange = (key: keyof typeof options, value: any) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  const handleOpenFile = async (selected: string[] | null, folder: boolean) => {
    const paths = selected ?? [];
    setFilepaths(paths);
    setIsFolder(folder);
    setSplitResult(null);
    setFolderPreviewImgPath("");

    if (folder) {
      setPreviewImgPath("");
      setImageCount(0);
      if (paths.length === 0) {
        setScanning(false);
        return;
      }
      setScanning(true);
      try {
        setImageCount(await window.api.scanImages({ srcPaths: paths }));
      } catch {
        setImageCount(0);
      } finally {
        setScanning(false);
      }
      return;
    }

    setScanning(false);
    setPreviewImgPath(paths[0] ?? "");
    setImageCount(paths.length);
  }

  const outputOverlapsSource = (() => {
    if (!outputDir || filepaths.length === 0) return false;
    return filepaths.some((sourcePath) =>
      isSameOrInside(outputDir, isFolder ? sourcePath : getDirectory(sourcePath)),
    );
  })();

  const runSplit = async () => {
    setSplitting(true);
    setSplitResult(null);
    const startedAt = performance.now();
    try {
      const savedFiles = await splitImageAndSave(
        filepaths,
        outputDir,
        options.outputSuffix,
        options.splitRowNum,
        options.splitColNum,
      );
      const elapsedSeconds = ((performance.now() - startedAt) / 1000).toFixed(2);
      setSplitResult({
        intent: "success",
        message: `已切分 ${savedFiles.length} 张图片，保存到 ${outputDir}，耗时 ${elapsedSeconds} 秒`,
      });
    } catch (error) {
      setSplitResult({ intent: "error", message: `切分失败：${formatError(error)}` });
    } finally {
      setSplitting(false);
    }
  };

  const handleExecute = () => {
    if (outputOverlapsSource) {
      setConfirmOpen(true);
      return;
    }
    void runSplit();
  };

  const executeDisabled = splitting || filepaths.length === 0 || outputDir === "";
  const disabledHint = splitting
    ? "正在执行切分，请稍候…"
    : filepaths.length === 0
      ? "请先选择图片文件或文件夹"
      : outputDir === ""
        ? "请先选择输出目录"
        : "";

  return (
    <section style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className={styles.header}>
        <div>
          <Button onClick={
            async () => {
              const file = await window.api.openFile({
                filters: openFileFilters,
                properties: ['openFile', 'multiSelections']
              });
              await handleOpenFile(file, false);
            }
          }>选择文件</Button>
          <Button style={{ marginLeft: "5px" }} onClick={
            async () => {
              const file = await window.api.openFile({
                properties: ['openDirectory']
              });
              await handleOpenFile(file, true);
            }
          }>选择文件夹</Button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1, minWidth: 0 }}>
          <List className={styles.pathList}>
            {filepaths.map((filepath) => {
              const active = !isFolder && filepath === previewImgPath;
              return (
                <ListItem
                  key={filepath}
                  className={isFolder ? undefined : active ? styles.selectedFileItem : styles.fileItem}
                  onClick={() => {
                    if (!isFolder) setPreviewImgPath(filepath);
                  }}
                >
                  <Tooltip content={filepath} relationship="description" withArrow>
                    <p className={styles.pathText}>{filepath}</p>
                  </Tooltip>
                </ListItem>
              );
            })}
          </List>
          {filepaths.length > 0 && (
            <span className={styles.metaText}>
              {isFolder
                ? scanning
                  ? "正在统计图片数量…"
                  : `共 ${imageCount} 张图片`
                : `已选择 ${imageCount} 个文件`}
            </span>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
        <Button onClick={
          async () => {
            const file = await window.api.openFile({
              properties: ['openDirectory']
            });
            setOutputDir(file?.[0] ?? "");
            setSplitResult(null);
          }
        }>选择输出目录</Button>
        <Tooltip content={outputDir || "尚未选择输出目录"} relationship="description" withArrow>
          <div className={styles.pathText}>{outputDir || "尚未选择输出目录"}</div>
        </Tooltip>
      </div>

      <div style={{ display: "flex", gap: "1rem", flex: 1, minHeight: 0 }}>
        <Card className={styles.paramCard} style={{ width: "280px" }}>
          <div className={styles.paramsScroll}>
          {
            isFolder && <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", whiteSpace: "nowrap" }}>
                {/* <div> */}
                <Label weight="semibold">文件夹参数</Label>
                {/* </div> */}
                <Checkbox label="包含子文件夹" labelPosition="before" checked={options.isRecursive} onChange={(e, data) => handleChange("isRecursive", data.checked)} />
              </div>
              <div>
                <Checkbox label="按文件名过滤" checked={options.isFilterByFilenameRegex} onChange={(e, data) => handleChange("isFilterByFilenameRegex", data.checked)} />
                <Input disabled={!options.isFilterByFilenameRegex} value={options.includeFilepathRegex} onChange={(e, data) => handleChange("includeFilepathRegex", data.value)} placeholder="输入正则表达式" />
                <Checkbox label="按文件名排除" checked={options.isExcludeByFilenameRegex} onChange={(e, data) => handleChange("isExcludeByFilenameRegex", data.checked)} />
                <Input disabled={!options.isExcludeByFilenameRegex} value={options.excludeFilepathRegex} onChange={(e, data) => handleChange("excludeFilepathRegex", data.value)} placeholder="输入正则表达式" />
              </div>
            </div>
          }
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Label weight="semibold">切分参数</Label>
              <Checkbox label="自动" labelPosition="before" checked={options.splitAuto} onChange={(e, data) => handleChange("splitAuto", data.checked)} />
            </div>
            <div className={styles.paramRow}>
              <div className={styles.paramRowItem}>
                <div>行:</div>
                <MxNumberInput className={styles.numInput} value={options.splitRowNum} min={1}
                  onChange={(newValue) => handleChange("splitRowNum", newValue)} /></div>
              <div className={styles.paramRowItem}>
                <div>列:</div>
                <MxNumberInput className={styles.numInput} value={options.splitColNum} min={1}
                  onChange={(newValue) => handleChange("splitColNum", newValue)} /></div>
            </div>
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Label weight="semibold">输出参数</Label>
            </div>
            <div>
              <InfoLabel info="若要按照切分数量使用多个后缀，则使用英文逗号分隔。">
                <Checkbox label="添加后缀" checked={options.outputAddSuffix} onChange={(e, data) => handleChange("outputAddSuffix", data.checked)} />
              </InfoLabel>
              <Input disabled={!options.outputAddSuffix} value={options.outputSuffix}
                onChange={(e, data) => {
                  handleChange("outputSuffix", data.value);
                }} placeholder="输入后缀" />
              <p>预览：</p>
              {renderPreviewSuffix(options.outputSuffix, options.splitAuto, options.splitRowNum, options.splitColNum)}
            </div>
          </div>
          </div>
          <CardFooter className={styles.footer}>
            <Button appearance="primary" disabled={executeDisabled} onClick={handleExecute}>
              {splitting ? "执行中…" : "开始执行"}
            </Button>
            {disabledHint && <p className={styles.hint}>{disabledHint}</p>}
          </CardFooter>
        </Card>
        <Card style={{ flex: 1, minWidth: 0 }}>
          {isFolder ? (
            <>
              <MxThumbnailGrid
                key={filepaths.join("|")}
                srcPaths={filepaths}
                style={folderPreviewImgPath ? { display: "none" } : undefined}
                onSelect={setFolderPreviewImgPath}
              />
              {folderPreviewImgPath && (
                <MxImage
                  filePath={folderPreviewImgPath}
                  row={options.splitRowNum}
                  col={options.splitColNum}
                  autoSplit={options.splitAuto}
                  onBack={() => setFolderPreviewImgPath("")}
                />
              )}
            </>
          ) : previewImgPath ? (
            <MxImage filePath={previewImgPath} row={options.splitRowNum} col={options.splitColNum} autoSplit={options.splitAuto} />
          ) : (
            <h1>{filepaths.length === 0 ? "先选择文件/文件夹" : "无法预览所选文件"}</h1>
          )}
        </Card>
      </div>

      <Dialog open={confirmOpen} onOpenChange={(_, data) => setConfirmOpen(data.open)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>确认输出位置</DialogTitle>
            <DialogContent>
              输出目录与源目录重叠，切分结果可能覆盖原始图片文件。是否继续执行？
            </DialogContent>
            <DialogActions>
              <DialogTrigger disableButtonEnhancement>
                <Button appearance="secondary">取消</Button>
              </DialogTrigger>
              <DialogTrigger disableButtonEnhancement>
                <Button appearance="primary" onClick={() => void runSplit()}>
                  继续执行
                </Button>
              </DialogTrigger>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog
        open={splitResult !== null}
        onOpenChange={(_, data) => {
          if (!data.open) setSplitResult(null);
        }}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{splitResult?.intent === "error" ? "切分失败" : "切分成功"}</DialogTitle>
            <DialogContent>{splitResult?.message}</DialogContent>
            <DialogActions>
              {splitResult?.intent === "success" && (
                <Button appearance="secondary" onClick={() => void window.api.openPath(outputDir)}>
                  打开输出目录
                </Button>
              )}
              <DialogTrigger disableButtonEnhancement>
                <Button appearance="primary">关闭</Button>
              </DialogTrigger>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </section>
  );
};