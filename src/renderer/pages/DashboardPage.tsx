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
});

export const DashboardPage = () => {
  const styles = useStyles();

  const [filepaths, setFilepaths] = useState<string[]>([]);
  const [isFolder, setIsFolder] = useState(false);
  const [options, setOptions] = useState<{
    isRecursive: boolean;
    isFilterByFilenameRegex: boolean;
    includeFilepathRegex: string;
    isExcludeByFilenameRegex: boolean;
    excludeFilepathRegex: string;
  }>({
    isRecursive: true,
    isFilterByFilenameRegex: false,
    includeFilepathRegex: "",
    isExcludeByFilenameRegex: false,
    excludeFilepathRegex: "",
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
              const file = await window.api.openFile([
                'openFile', 'multiSelections'
              ]);
              setFilepaths(file ?? []);
              setIsFolder(false);
            }
          }>选择文件</Button>
          <Button onClick={
            async () => {
              const file = await window.api.openFile([
                'openDirectory'
              ]);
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
        <Card style={{ width: "200px" }}>
          {
            isFolder && <div>
              <Label style={{ marginBottom: "1rem" }}>文件夹参数</Label>
              <Checkbox label="包含子文件夹" checked={options.isRecursive} onChange={(e, data) => handleChange("isRecursive", data.checked)} />
              <Checkbox label="按文件名过滤" checked={options.isFilterByFilenameRegex} onChange={(e, data) => handleChange("isFilterByFilenameRegex", data.checked)} />
              <Input disabled={!options.isFilterByFilenameRegex} value={options.includeFilepathRegex} onChange={(e, data) => handleChange("includeFilepathRegex", data.value)} placeholder="输入正则表达式" />
              <Checkbox label="按文件名排除" checked={options.isExcludeByFilenameRegex} onChange={(e, data) => handleChange("isExcludeByFilenameRegex", data.checked)} />
              <Input disabled={!options.isExcludeByFilenameRegex} value={options.excludeFilepathRegex} onChange={(e, data) => handleChange("excludeFilepathRegex", data.value)} placeholder="输入正则表达式" />
            </div>
          }
          <div>
            <Label style={{ marginBottom: "1rem" }}>切分参数</Label>
            <div>
              <span>行: <Input type="number" style={{ width: "60px" }} /></span>
              <span>列: <Input type="number" style={{ width: "60px" }} /></span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>X: <Input type="number" style={{ width: "60px" }} /></span>
              <span>Y: <Input type="number" style={{ width: "60px" }} /></span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>OffestX: <Input type="number" style={{ width: "60px" }} /></span>
              <span>OffestY: <Input type="number" style={{ width: "60px" }} /></span>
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
        </Card>
      </div>

    </section>
  );
};
