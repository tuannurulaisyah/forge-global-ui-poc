import React, { useEffect, useState } from "react";
import { events, view } from "@forge/bridge";
import { Box, Stack, Text } from "@atlaskit/primitives";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SNAPSHOT_EVENT = "USER_DATA_SNAPSHOT";

const PALETTE = [
  "#36a2eb",
  "#ff6384",
  "#4bc0c0",
  "#ffce56",
  "#9966ff",
  "#ff9f40",
  "#c9cbcf",
];

const toRows = (keys, datasets, xKey) =>
  keys.map((x, i) => ({
    [xKey]: x,
    ...Object.fromEntries(
      Object.entries(datasets).map(([name, values]) => [name, values[i] ?? 0]),
    ),
  }));

const ChartSection = ({ title, children }) => (
  <Stack space="space.100">
    <Text weight="bold">{title}</Text>
    <Box style={{ height: 360 }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </Box>
  </Stack>
);

const UserDataSnapshotChart = () => {
  const [result, setResult] = useState(null);

  useEffect(() => {
    view.theme.enable();
    const subscription = events.on(SNAPSHOT_EVENT, setResult);
    return () => {
      subscription.then((s) => s.unsubscribe());
    };
  }, []);

  if (!result) return null;

  const trend = result.trend;
  if (!trend?.labels?.length) return null;

  return (
    <Stack space="space.300">
      <ChartSection title="License Count Trend">
        <LineChart data={toRows(trend.labels, trend.datasets, "label")}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          {Object.keys(trend.datasets).map((name, i) => (
            <Line
              key={name}
              type="monotone"
              dataKey={name}
              stroke={PALETTE[i % PALETTE.length]}
              strokeWidth={2}
              connectNulls
            />
          ))}
        </LineChart>
      </ChartSection>
    </Stack>
  );
};

export default UserDataSnapshotChart;
