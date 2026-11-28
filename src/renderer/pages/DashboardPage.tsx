import {
  Badge,
  Button,
  Card,
  makeStyles,
} from "@fluentui/react-components";
import {
  ArrowDownRegular,
  ArrowUpRegular,
  DesktopRegular,
  PeopleRegular,
  ShieldCheckmarkRegular,
  TimerRegular,
} from "@fluentui/react-icons";
import type { ReactElement } from "react";

type Stat = {
  label: string;
  icon: ReactElement;
  value: string;
  delta: string;
  trend: "up" | "down";
};

const stats: Stat[] = [
  { label: "Active users", icon: <PeopleRegular />, value: "12,483", delta: "+12.4%", trend: "up" },
  { label: "Sessions", icon: <DesktopRegular />, value: "48.1k", delta: "+3.2%", trend: "up" },
  {
    label: "Crash-free sessions",
    icon: <ShieldCheckmarkRegular />,
    value: "99.6%",
    delta: "+0.2%",
    trend: "up",
  },
  {
    label: "Avg. session length",
    icon: <TimerRegular />,
    value: "12m 34s",
    delta: "-1.8%",
    trend: "down",
  },
];

const data: {
  filepath: string | null;
} = {
  filepath: null,
}


const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
  },
  title: {
    margin: 0,
  },
});

export const DashboardPage = () => {
  const styles = useStyles();

  return (
    <section>
      <div className={styles.header}>
        <Button onClick={
          async () => {
            const file = await window.electronAPI.openFile();
            data.filepath = file;
          }
        }>选择文件/文件夹</Button>
        <p>{data.filepath}</p>
      </div>

      <div className={styles.statsGrid}>
        {stats.map((stat) => (
          <Card key={stat.label} className={styles.statCard}>
            <span className={styles.statLabel}>
              {stat.icon}
              {stat.label}
            </span>
            <span className={styles.statValue}>{stat.value}</span>
            <Badge
              className={styles.statDelta}
              appearance="tint"
              color={stat.trend === "up" ? "success" : "danger"}
              icon={stat.trend === "up" ? <ArrowUpRegular /> : <ArrowDownRegular />}
            >
              {stat.delta}
            </Badge>
          </Card>
        ))}
      </div>
    </section>
  );
};
