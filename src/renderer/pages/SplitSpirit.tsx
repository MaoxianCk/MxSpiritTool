import {
  Badge,
  Button,
  Card,
  Checkbox,
  InfoLabel,
  Input,
  Label,
  List,
  ListItem,
  makeStyles,
  Tooltip,
  tokens,
  CardFooter
} from "@fluentui/react-components";
import {
  ArrowDownRegular,
  ArrowUpRegular,
  DesktopRegular,
  PeopleRegular,
  ShieldCheckmarkRegular,
  TimerRegular,
} from "@fluentui/react-icons";
import { useState, type ReactElement } from "react";
import { MxNumberInput } from "../components/MxNumberInput";
import { MxImage } from "../components/MxImage";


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
    justifyContent: "space-between",
    gap: "5px",
  },
  numInput: {
    width: "64px",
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

import { splitImageAndSave, splitOutputSuffix } from "../utils";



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

  const [outputDir, setOutputDir] = useState<string>("");
  const [filepaths, setFilepaths] = useState<string[]>(["F:\\GodotProjects\\素材\\Free Sample\\AmmoBox5.png"]);
  const [previewImgPath, setPreviewImgPath] = useState<string>("F:\\GodotProjects\\素材\\Free Sample\\AmmoBox5.png");
  const [isFolder, setIsFolder] = useState(false);
  const [options, setOptions] = useState<{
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
  }>({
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
  })

  const handleChange = (key: keyof typeof options, value: any) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  const handleOpenFile = (filepaths: string[] | null, isFolder: boolean) => {
    setFilepaths(filepaths ?? []);
    setIsFolder(isFolder);

    if (isFolder) {
      setPreviewImgPath("");
    }
    else {
      setPreviewImgPath(filepaths?.[0] ?? "");
    }
  }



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
              handleOpenFile(file, false);
            }
          }>选择文件</Button>
          <Button style={{ marginLeft: "5px" }} onClick={
            async () => {
              const file = await window.api.openFile({
                properties: ['openDirectory']
              });
              handleOpenFile(file, true);
            }
          }>选择文件夹</Button>
        </div>
        <List className={styles.pathList}>
          {filepaths.map((filepath) => (
            <ListItem>
              <Tooltip content={filepath} relationship="description" withArrow>
                <p>{filepath}</p>
              </Tooltip>
            </ListItem>
          ))}
        </List>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <Button onClick={
          async () => {
            const file = await window.api.openFile({
              properties: ['openDirectory']
            });
            setOutputDir(file?.[0] ?? "");
          }
        }>选择输出目录</Button>
        <div>{outputDir}</div>
      </div>

      <div style={{ display: "flex", gap: "1rem", flex: 1, minHeight: 0 }}>
        <Card style={{ width: "235px" }}>
          {
            isFolder && <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
          <CardFooter>
            <Button appearance="primary" disabled={filepaths.length === 0 || outputDir === ""}  onClick={
              async () => {
                await splitImageAndSave(filepaths, outputDir, options.outputSuffix, options.splitRowNum, options.splitColNum);
              }
            }>开始执行</Button>
          </CardFooter>
        </Card>
        <Card style={{ flex: 1, minWidth: 0 }}>
          {filepaths.length === 0 && previewImgPath && previewImgPath !== "" ? (
            <h1>先选择文件/文件夹</h1>
          ) : (
            <MxImage filePath={previewImgPath} row={options.splitRowNum} col={options.splitColNum} autoSplit={options.splitAuto} />
          )
          }
        </Card>
      </div>

    </section>
  );
};
