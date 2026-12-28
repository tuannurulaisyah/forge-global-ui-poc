import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Lozenge,
  Pagination,
  RadioGroup,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  Textfield,
  xcss,
} from "@forge/react";
import { invoke } from "@forge/bridge";

const mainContainer = xcss({
  width: "100%",
  paddingBlock: "space.200",
  paddingInline: "space.400",
});
const cellContainer = xcss({ width: "33%" });

const PAGE_SIZE = 20;

const EMPTY_FILTERS = {
  accountId: "",
  name: "",
  email: "",
  division: null,
  sites: [],
  userStatus: "Active",
  orderNumber: "",
  noCOS: false,
};

const STATUS_OPTIONS = ["All", "Active", "Inactive"].map((value) => ({
  name: "userStatus",
  value,
  label: value,
}));

const HEAD = {
  cells: [
    "Account ID",
    "Division",
    "Name",
    "Email Address",
    "Cost Center",
    "Order No.",
    "Sub Order No.",
    "Accounting Order No.",
    "Site Name",
    "Status",
  ].map((content) => ({ key: content, content })),
};

const na = (value) => value || "N/A";

const toRow = (item, index) => ({
  key: `${item.accountId}-${index}`,
  cells: [
    { key: "accountId", content: na(item.accountId) },
    { key: "division", content: na(item.divisionName) },
    { key: "name", content: na(item.publicName) },
    { key: "email", content: na(item.emailAddress) },
    { key: "costCenter", content: na(item.costCenter) },
    { key: "legacyOrder", content: na(item.legacyOrderNumber) },
    { key: "legacySubOrder", content: na(item.legacySubOrderNumber) },
    { key: "order", content: na(item.orderNumber) },
    {
      key: "sites",
      content: item.sites?.length ? (
        <Stack space="space.050">
          {item.sites.map((site) => (
            <Text key={site.siteName}>{site.siteName}</Text>
          ))}
        </Stack>
      ) : (
        "N/A"
      ),
    },
    {
      key: "status",
      content: item.sites?.length ? (
        <Stack space="space.050">
          {item.sites.map((site) => (
            <Lozenge
              key={site.siteName}
              appearance={site.active ? "success" : "removed"}
            >
              {site.active ? "Active" : "Inactive"}
            </Lozenge>
          ))}
        </Stack>
      ) : (
        "N/A"
      ),
    },
  ],
});

// RadioGroup's onChange passes an event, not the selected value
const fromEvent = (handler) => (e) => handler(e?.target?.value ?? e);

const Field = ({ label, children }) => (
  <Box xcss={cellContainer}>
    <Stack space="space.050">
      <Label labelFor={label}>{label}</Label>
      {children}
    </Stack>
  </Box>
);

const FirstMenu = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(null);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [divisions, setDivisions] = useState([]);
  const [sites, setSites] = useState([]);

  useEffect(() => {
    invoke("getUserReportDivisions")
      .then(setDivisions)
      .catch((e) => setError(e?.message || "Failed to load divisions"));
    invoke("getUserReportSites")
      .then(setSites)
      .catch((e) => setError(e?.message || "Failed to load sites"));
  }, []);

  useEffect(() => {
    if (!applied) return;
    setLoading(true);
    setError(null);
    invoke("getUserReport", {
      accountId: applied.accountId.trim(),
      name: applied.name.trim(),
      email: applied.email.trim(),
      division: applied.division?.value,
      siteIds: applied.sites.map((s) => s.value),
      userStatus: applied.userStatus,
      orderNumber: applied.orderNumber.trim(),
      noCOS: applied.noCOS,
      page,
      size: PAGE_SIZE,
    })
      .then(({ rows: data, totalRecords }) => {
        setRows(data);
        setTotal(totalRecords);
      })
      .catch((e) => setError(e?.message || "Failed to load the report"))
      .finally(() => setLoading(false));
  }, [applied, page]);

  const setFilter = (key) => (value) =>
    setFilters((current) => ({ ...current, [key]: value }));

  // Like AIP: picking a division narrows the site list and selects all its sites
  const changeDivision = (division) => {
    setFilters((current) => ({ ...current, division, sites: [] }));
    invoke("getUserReportSites", { divisionId: division?.value })
      .then((divisionSites) => {
        setSites(divisionSites);
        setFilters((current) => ({
          ...current,
          sites: division
            ? divisionSites.map((s) => ({ label: s.name, value: s.id }))
            : [],
        }));
      })
      .catch((e) => setError(e?.message || "Failed to load sites"));
  };

  const applyFilters = () => {
    setPage(0);
    setApplied(filters);
  };

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS, userStatus: "All" });
    setPage(0);
    setApplied(null);
    setRows([]);
    setTotal(0);
    invoke("getUserReportSites")
      .then(setSites)
      .catch(() => {});
  };

  const divisionOptions = divisions.map((d) => ({
    label: d.divisionName,
    value: d.id,
  }));
  const siteOptions = sites.map((s) => ({ label: s.name, value: s.id }));
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Box xcss={mainContainer}>
      <Stack space="space.200">
        <Heading size="large">User Report</Heading>
        <Text>View detailed user information across divisions and sites</Text>

        <Inline space="space.200" alignBlock="start">
          <Field label="Account ID">
            <Textfield
              placeholder="e.g., 557058:f2a4c97d"
              value={filters.accountId}
              onChange={(e) => setFilter("accountId")(e.target.value)}
            />
          </Field>
          <Field label="Name">
            <Textfield
              placeholder="Enter user name"
              value={filters.name}
              onChange={(e) => setFilter("name")(e.target.value)}
            />
          </Field>
          <Field label="Email Address">
            <Textfield
              placeholder="user@example.com"
              value={filters.email}
              onChange={(e) => setFilter("email")(e.target.value)}
            />
          </Field>
        </Inline>

        <Inline space="space.200" alignBlock="start">
          <Field label="Division">
            <Select
              isClearable
              placeholder="Select Division"
              options={divisionOptions}
              value={filters.division}
              onChange={changeDivision}
            />
          </Field>
          <Field label="Site Name">
            <Select
              isMulti
              placeholder="Select Sites"
              options={siteOptions}
              value={filters.sites}
              onChange={setFilter("sites")}
            />
          </Field>
          <Field label="Status">
            <RadioGroup
              name="userStatus"
              options={STATUS_OPTIONS}
              value={filters.userStatus}
              onChange={fromEvent(setFilter("userStatus"))}
            />
          </Field>
        </Inline>

        <Inline space="space.200" alignBlock="start">
          <Field label="Order Number">
            <Textfield
              placeholder="Enter order number"
              value={filters.orderNumber}
              onChange={(e) => setFilter("orderNumber")(e.target.value)}
            />
          </Field>
          <Box xcss={cellContainer}>
            <Checkbox
              label="Show only users with missing billing information"
              isChecked={filters.noCOS}
              onChange={(e) => setFilter("noCOS")(e.target.checked)}
            />
          </Box>
        </Inline>

        <Inline space="space.200" alignInline="end">
          <Button onClick={clearFilters}>Clear Filters</Button>
          <Button appearance="primary" onClick={applyFilters}>
            Apply Filters
          </Button>
        </Inline>

        {error && (
          <SectionMessage appearance="error" title="Unable to load report">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {loading ? (
          <Spinner size="large" />
        ) : (
          <>
            {/* <Text>{total} records</Text> */}
            <DynamicTable
              head={HEAD}
              rows={rows.map(toRow)}
              emptyView="No records found"
            />
            {total > 0 && (
              <Pagination
                pages={Array.from({ length: pageCount }, (_, i) => i + 1)}
                selectedIndex={page}
                onChange={(_, newPage) => setPage(newPage - 1)}
              />
            )}
          </>
        )}
      </Stack>
    </Box>
  );
};

export default FirstMenu;
