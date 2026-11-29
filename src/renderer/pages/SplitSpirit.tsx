import {
  Badge,
  Button,
  Card,
  Checkbox,
  Input,
  Label,
  List,
  ListItem,
  makeStyles,
  Tooltip,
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

export const SplitSpirit = () => {
  const styles = useStyles();

  const [filepaths, setFilepaths] = useState<string[]>(["F:\\GodotProjects\\素材\\Free Sample\\AmmoBox5.png"]);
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
  }>({
    isRecursive: true,
    isFilterByFilenameRegex: false,
    includeFilepathRegex: "",
    isExcludeByFilenameRegex: false,
    excludeFilepathRegex: "",
    splitAuto: true,
    splitRowNum: 1,
    splitColNum: 1,
  })

  const handleChange = (key: keyof typeof options, value: any) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <section style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className={styles.header}>
        <div>
          <Button onClick={
            async () => {
              const file = await window.api.openFile({
                filters: openFileFilters,
                properties: ['openFile', 'multiSelections']
              });
              setFilepaths(file ?? []);
              setIsFolder(false);
            }
          }>选择文件</Button>
          <Button style={{ marginLeft: "5px" }} onClick={
            async () => {
              const file = await window.api.openFile({
                properties: ['openDirectory']
              });
              setFilepaths(file ?? []);
              setIsFolder(true);
              console.log(file);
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

      <div style={{ display: "flex", gap: "1rem", flex: 1 }}>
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
        </Card>
        <Card style={{ flex: 1 }}>
          {filepaths.length === 0 ? (
            <h1>先选择文件/文件夹</h1>
          ) : (
            <h1>Preview</h1>
          )
          }

          <pre>
            {JSON.stringify(options, null, 2)}
          </pre>

          <MxImage filePath={filepaths[0]} row={options.splitRowNum} col={options.splitColNum} autoSplit={options.splitAuto} />
        </Card>
      </div>

    </section>
  );
};
