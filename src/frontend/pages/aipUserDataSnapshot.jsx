import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  DatePicker,
  DynamicTable,
  Frame,
  Heading,
  Inline,
  Label,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  xcss,
} from "@forge/react";
import { events, invoke } from "@forge/bridge";

const mainContainer = xcss({
  width: "100%",
  paddingBlock: "space.200",
  paddingInline: "space.400",
});
const cellContainer = xcss({ width: "33%" });

const SNAPSHOT_EVENT = "USER_DATA_SNAPSHOT";

const LEVEL_OPTIONS = [
  { label: "All Divisions", value: "Organization" },
  { label: "Division", value: "Division" },
  { label: "Site", value: "Site" },
];

const Field = ({ label, children }) => (
  <Box xcss={cellContainer}>
    <Stack space="space.050">
      <Label labelFor={label}>{label}</Label>
      {children}
    </Stack>
  </Box>
);

const buildTable = (level, result) => {
  const { trend, breakdown } = result;
  if (level === "Organization" && breakdown?.entities?.length > 0) {
    const products = Object.keys(breakdown.datasets);
    const rows = breakdown.entities.map((entity, i) => [
      entity,
      ...products.map((p) => breakdown.datasets[p][i] ?? 0),
    ]);
    const totals = products.map((_, c) =>
      rows.reduce((sum, row) => sum + (Number(row[c + 1]) || 0), 0),
    );
    return {
      columns: ["Division", ...products],
      rows: [...rows, ["Total", ...totals]],
    };
  }
  if (trend?.labels?.length > 0) {
    const groups = Object.keys(trend.datasets);
    return {
      columns: ["Period", ...groups],
      rows: trend.labels.map((label, i) => [
        label,
        ...groups.map((g) => trend.datasets[g][i] ?? 0),
      ]),
    };
  }
  return null;
};

const toIsoDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const defaultEndDate = () => toIsoDate(new Date());
const defaultStartDate = () => {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  return toIsoDate(date);
};

const AipUserDataSnapshot = () => {
  const [result, setResult] = useState(null);
  const [appliedLevel, setAppliedLevel] = useState(null);
  const [level, setLevel] = useState(LEVEL_OPTIONS[0]);
  const [division, setDivision] = useState(null);
  const [site, setSite] = useState(null);
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [divisions, setDivisions] = useState([]);
  const [siteUrls, setSiteUrls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    invoke("getUserReportDivisions")
      .then(setDivisions)
      .catch((e) => setError(e?.message || "Failed to load divisions"));
    invoke("getUserDataSnapshotSiteUrls")
      .then(setSiteUrls)
      .catch((e) => setError(e?.message || "Failed to load sites"));
  }, []);

  const divisionOptions = divisions.map((d) => ({
    label: d.divisionName,
    value: d.divisionName,
  }));
  const siteOptions = siteUrls.map((url) => ({ label: url, value: url }));

  const table = result ? buildTable(appliedLevel, result) : null;

  const targetMissing =
    (level.value === "Division" && !division) ||
    (level.value === "Site" && !site);

  const changeLevel = (option) => {
    setLevel(option);
    setDivision(null);
    setSite(null);
  };

  const applyFilters = () => {
    setLoading(true);
    setError(null);
    invoke("getUserDataSnapshot", {
      division: level.value === "Division" ? division.value : "",
      siteUrl: level.value === "Site" ? site.value : "",
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    })
      .then((data) => {
        setResult(data);
        setAppliedLevel(level.value);
        // The chart lives in the Frame, which listens for this event
        return events.emit(SNAPSHOT_EVENT, { trend: data.trend });
      })
      .catch((e) => setError(e?.message || "Failed to load the snapshot"))
      .finally(() => setLoading(false));
  };

  return (
    <Box xcss={mainContainer}>
      <Stack space="space.200">
        <Heading size="large">User Data Snapshot</Heading>

        <Inline space="space.200" alignBlock="start">
          <Field label="Filter Level">
            <Select
              options={LEVEL_OPTIONS}
              value={level}
              onChange={changeLevel}
            />
          </Field>
          {level.value === "Division" && (
            <Field label="Division">
              <Select
                placeholder="Select Division"
                options={divisionOptions}
                value={division}
                onChange={setDivision}
              />
            </Field>
          )}
          {level.value === "Site" && (
            <Field label="Site">
              <Select
                placeholder="Select Site"
                options={siteOptions}
                value={site}
                onChange={setSite}
              />
            </Field>
          )}
        </Inline>

        <Inline space="space.200" alignBlock="start">
          <Field label="Start Date">
            <DatePicker
              value={startDate}
              onChange={setStartDate}
              dateFormat="YYYY-MM-DD"
            />
          </Field>
          <Field label="End Date">
            <DatePicker
              value={endDate}
              onChange={setEndDate}
              dateFormat="YYYY-MM-DD"
            />
          </Field>
        </Inline>

        <Inline space="space.200" alignInline="end">
          <Button
            appearance="primary"
            isDisabled={targetMissing || loading}
            onClick={applyFilters}
          >
            Apply Filters
          </Button>
        </Inline>

        {error && (
          <SectionMessage appearance="error" title="Unable to load snapshot">
            <Text>{error}</Text>
          </SectionMessage>
        )}
        {loading && <Spinner size="large" />}

        <Frame resource="frame" />

        {table && (
          <DynamicTable
            head={{
              cells: table.columns.map((content) => ({
                key: content,
                content,
              })),
            }}
            rows={table.rows.map((row, i) => ({
              key: `${row[0]}-${i}`,
              cells: row.map((content, c) => ({
                key: `${i}-${c}`,
                content: String(content),
              })),
            }))}
          />
        )}
        {result && !table && (
          <Text>No data found for the selected filters</Text>
        )}
      </Stack>
    </Box>
  );
};

export default AipUserDataSnapshot;
