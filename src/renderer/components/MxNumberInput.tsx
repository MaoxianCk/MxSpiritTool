import { makeStyles, mergeClasses } from "@fluentui/react-components";
import { useState, type ReactElement } from "react";

const useStyles = makeStyles({
  root: {
    boxSizing: "border-box",
    minWidth: 0,
    height: "30px",
    borderRadius: "4px",
    border: "1px solid #d1d1d1",
    paddingInline: "2px",
    "&:focus, &:focus-visible": {
      outlineStyle: "none",
    },
  },
});

export const MxNumberInput = ({ className, style, min, max, value, onChange }: { className?: string, style?: React.CSSProperties, min?: number, max?: number, value: number, onChange: (newValue: number) => void }): ReactElement => {
  const styles = useStyles();
  const [innerValue, setInnerValue] = useState(value);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInnerValue(Number(e.target.value));
    onChange(Number(e.target.value));
  }
  return (
    <input
      type="number"
      min={min}
      max={max}
      className={mergeClasses(styles.root, className)}
      style={style}
      value={innerValue}
      onChange={handleChange}
    />
  )
}