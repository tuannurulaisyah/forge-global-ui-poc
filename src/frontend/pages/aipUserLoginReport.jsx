import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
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
const container = xcss({
  width: "100%",
});
const cellContainer = xcss({
  width: "33%",
});

const PAGE_SIZE = 20;

const EMPTY_FILTERS = {
  filterLevel: "Division",
  division: null,
  sites: [],
  email: "",
  accountId: "",
  accountStatuses: [],
  userTypes: [],
  products: [],
  domains: [],
  productStatus: "ALL",
  environment: "ALL",
  activeApiToken: "ALL",
};

const toRadioOptions = (name, options) =>
  options.map(([value, label]) => ({ name, value, label }));

const FILTER_LEVEL_OPTIONS = toRadioOptions("filterLevel", [
  ["Division", "Division"],
  ["Site", "Site"],
]);
const PRODUCT_STATUS_OPTIONS = toRadioOptions("productStatus", [
  ["ALL", "Show all products"],
  ["ACTIVE", "Active products (Only)"],
  ["INACTIVE", "Inactive more than 90 days"],
  ["NEVER_LOGGED_IN", "Never Logged In"],
]);
const ENVIRONMENT_OPTIONS = toRadioOptions("environment", [
  ["ALL", "All"],
  ["PRODUCTIVE", "Productive"],
  ["SANDBOX", "Sandbox"],
]);
const API_TOKEN_OPTIONS = toRadioOptions("activeApiToken", [
  ["ALL", "All"],
  ["YES", "Yes"],
  ["NO", "No"],
]);

const USER_TYPE_OPTIONS = [
  "ASSIGNEE_USER",
  "ORGANIZATION_ADMIN",
  "TECHNICAL_USER",
].map((value) => ({ label: value, value }));

const STATUS_APPEARANCE = {
  active: "success",
  inactive: "removed",
  deactivated: "moved",
};

const HEAD = {
  cells: [
    "User",
    "User Type",
    "Account Status",
    "Active API Token",
    "Division",
    "Site",
    "Product",
    "Last Access Date",
    "Last Login",
  ].map((content) => ({ key: content, content })),
};

const toRow = (item, index) => ({
  key: `${item.accountId}-${item.site}-${item.product}-${index}`,
  cells: [
    {
      key: "user",
      content: `${item.email || "N/A"} (${item.accountId || "N/A"})`,
    },
    { key: "type", content: item.userType || "N/A" },
    {
      key: "status",
      content: (
        <Lozenge
          appearance={STATUS_APPEARANCE[item.accountStatus] || "default"}
        >
          {item.accountStatus || "N/A"}
        </Lozenge>
      ),
    },
    {
      key: "token",
      content: (
        <Lozenge appearance={item.activeApiToken ? "success" : "default"}>
          {item.activeApiToken ? "Yes" : "No"}
        </Lozenge>
      ),
    },
    { key: "division", content: item.division || "N/A" },
    { key: "site", content: item.site || "N/A" },
    { key: "product", content: item.product },
    { key: "access", content: item.lastActiveDate?.slice(0, 10) || "N/A" },
    { key: "login", content: item.lastLogin || "N/A" },
  ],
});

const values = (options) => options.map((o) => o.value);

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

const AipPage = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(null);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [options, setOptions] = useState({
    divisions: [],
    sites: [],
    accountStatuses: [],
    products: [],
    domains: [],
  });

  useEffect(() => {
    invoke("getUserLogInReportFilterOptions")
      .then(setOptions)
      .catch((e) => setError(e?.message || "Failed to load filter options"));
  }, []);

  useEffect(() => {
    if (!applied) return;
    setLoading(true);
    setError(null);
    invoke("getUserLogInReport", {
      division: applied.division?.value,
      sites: values(applied.sites),
      email: applied.email.trim(),
      accountId: applied.accountId.trim(),
      accountStatuses: values(applied.accountStatuses),
      userTypes: values(applied.userTypes),
      productIds: values(applied.products),
      domains: values(applied.domains),
      productStatus: applied.productStatus,
      environment: applied.environment,
      activeApiToken: applied.activeApiToken,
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
    setFilters({ ...filters, [key]: value });

  const changeFilterLevel = (filterLevel) =>
    setFilters({ ...filters, filterLevel, division: null, sites: [] });

  const targetSelected =
    filters.filterLevel === "Division"
      ? filters.division !== null
      : filters.sites.length > 0;

  const applyFilters = () => {
    setPage(0);
    setApplied(filters);
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setPage(0);
    setApplied(null);
    setRows([]);
    setTotal(0);
  };

  const divisionOptions = [
    { label: "All Divisions", value: "ALL" },
    { label: "No Division", value: "-" },
    ...options.divisions.map((d) => ({ label: d.divisionName, value: d.id })),
  ];
  const siteOptions = options.sites.map((s) => ({ label: s, value: s }));
  const accountStatusOptions = [
    { label: "No Account Status", value: "-" },
    ...options.accountStatuses.map((s) => ({ label: s.name, value: s.id })),
  ];
  const productOptions = options.products.map((p) => ({
    label: p.productName,
    value: p.id,
  }));
  const domainOptions = options.domains.map((d) => ({ label: d, value: d }));

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Box xcss={mainContainer}>
      <Stack space="space.200">
        <Heading size="large">User Log-In Report</Heading>
        <Text>View user login activity across all Atlassian products</Text>

        <Box xcss={container}>
          <Stack space="space.200">
            <Inline space="space.200" alignBlock="start">
              <Field label="Filter Level">
                <RadioGroup
                  name="filterLevel"
                  options={FILTER_LEVEL_OPTIONS}
                  value={filters.filterLevel}
                  onChange={fromEvent(changeFilterLevel)}
                />
              </Field>
              {filters.filterLevel === "Division" ? (
                <Field label="Division *">
                  <Select
                    placeholder="Select Division"
                    options={divisionOptions}
                    value={filters.division}
                    onChange={setFilter("division")}
                  />
                </Field>
              ) : (
                <Field label="Site *">
                  <Select
                    isMulti
                    placeholder="Select Site"
                    options={siteOptions}
                    value={filters.sites}
                    onChange={setFilter("sites")}
                  />
                </Field>
              )}
              <Field label="Email Address">
                <Textfield
                  placeholder="user@example.com"
                  value={filters.email}
                  onChange={(e) => setFilter("email")(e.target.value)}
                />
              </Field>
            </Inline>

            <Inline space="space.200" alignBlock="start">
              <Field label="Atlassian ID">
                <Textfield
                  placeholder="e.g., 557058:f2a4c97d"
                  value={filters.accountId}
                  onChange={(e) => setFilter("accountId")(e.target.value)}
                />
              </Field>
              <Field label="Account Status">
                <Select
                  isMulti
                  placeholder="Select Account Status"
                  options={accountStatusOptions}
                  value={filters.accountStatuses}
                  onChange={setFilter("accountStatuses")}
                />
              </Field>
              <Field label="User Type">
                <Select
                  isMulti
                  placeholder="Select User Type"
                  options={USER_TYPE_OPTIONS}
                  value={filters.userTypes}
                  onChange={setFilter("userTypes")}
                />
              </Field>
            </Inline>

            <Inline space="space.200" alignBlock="start">
              <Field label="Product">
                <Select
                  isMulti
                  placeholder="Select Product"
                  options={productOptions}
                  value={filters.products}
                  onChange={setFilter("products")}
                />
              </Field>
              <Field label="Domain">
                <Select
                  isMulti
                  placeholder="Select Domain"
                  options={domainOptions}
                  value={filters.domains}
                  onChange={setFilter("domains")}
                />
              </Field>
            </Inline>

            <Inline space="space.200" alignBlock="start">
              <Field label="Product Status">
                <RadioGroup
                  name="productStatus"
                  options={PRODUCT_STATUS_OPTIONS}
                  value={filters.productStatus}
                  onChange={fromEvent(setFilter("productStatus"))}
                />
              </Field>
              <Field label="Environment">
                <RadioGroup
                  name="environment"
                  options={ENVIRONMENT_OPTIONS}
                  value={filters.environment}
                  onChange={fromEvent(setFilter("environment"))}
                />
              </Field>
              <Field label="Active API Token">
                <RadioGroup
                  name="activeApiToken"
                  options={API_TOKEN_OPTIONS}
                  value={filters.activeApiToken}
                  onChange={fromEvent(setFilter("activeApiToken"))}
                />
              </Field>
            </Inline>

            <Inline space="space.200" alignInline="end">
              <Button onClick={clearFilters}>Clear Filters</Button>
              <Button
                appearance="primary"
                isDisabled={!targetSelected}
                onClick={applyFilters}
              >
                Apply Filters
              </Button>
            </Inline>
          </Stack>
        </Box>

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

export default AipPage;
