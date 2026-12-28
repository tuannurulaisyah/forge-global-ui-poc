import Resolver from "@forge/resolver";
import { fetch } from "@forge/api";

const resolver = new Resolver();

const callAip = async (
  path,
  params = {},
  { method = "GET", body: requestBody } = {},
) => {
  const baseUrl = process.env.AIP_BASE_URL?.replace(/\/+$/, "");
  const apiKey = process.env.AIP_API_KEY;
  if (!baseUrl || !apiKey) {
    throw new Error(
      "AIP_BASE_URL and AIP_API_KEY must be configured as Forge variables",
    );
  }

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });
  const qs = query.toString();

  const response = await fetch(`${baseUrl}${path}${qs ? `?${qs}` : ""}`, {
    method,
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
      ...(requestBody && { "Content-Type": "application/json" }),
    },
    ...(requestBody && { body: JSON.stringify(requestBody) }),
  });
  if (!response.ok) {
    const errorBody = (await response.text()).slice(0, 500);
    console.error(
      `AIP ${baseUrl}${path} failed: ${response.status} ${response.statusText}`,
      errorBody,
    );
    throw new Error(
      `AIP request failed: ${response.status} ${response.statusText}`,
    );
  }
  const body = await response.json();
  if (body.succeeded === false) {
    throw new Error(body.errorDescription || "AIP request failed");
  }
  return body;
};

resolver.define("getUserLogInReport", async ({ payload }) => {
  const {
    division,
    sites = [],
    email,
    accountId,
    accountStatuses = [],
    userTypes = [],
    productIds = [],
    domains = [],
    productStatus,
    environment,
    activeApiToken,
    page = 0,
    size = 20,
  } = payload || {};

  const params = {
    sites: sites.join(","),
    email,
    accountId,
    accountStatuses: accountStatuses.join(","),
    productIds: productIds.join(","),
    userTypes: userTypes.join(","),
    domains: domains.join(","),
    productStatus: productStatus !== "ALL" ? productStatus : undefined,
    environment: environment !== "ALL" ? environment : undefined,
    activeApiToken:
      activeApiToken === "YES"
        ? true
        : activeApiToken === "NO"
          ? false
          : undefined,
    page,
    size,
  };
  // '-' means "No Division" and is sent as an empty divisionId; 'ALL' sends nothing
  if (division === "-") {
    params.divisionId = "";
  } else if (division && division !== "ALL") {
    params.divisionId = division;
  }

  const body = await callAip("/user-log-in-report", params);
  return { rows: body.resultList ?? [], totalRecords: body.totalRecords ?? 0 };
});

resolver.define("getUserLogInReportFilterOptions", async () => {
  const [divisions, sites, accountStatuses, products, domains] =
    await Promise.all([
      callAip("/user-log-in-report/division"),
      callAip("/user-log-in-report/site/url"),
      callAip("/user-log-in-report/account-status"),
      callAip("/user-log-in-report/product"),
      callAip("/user-log-in-report/domains"),
    ]);
  return {
    divisions: (divisions.resultList ?? []).map(({ id, divisionName }) => ({
      id,
      divisionName,
    })),
    sites: sites.resultList ?? [],
    accountStatuses: (accountStatuses.resultList ?? []).map(({ id, name }) => ({
      id,
      name,
    })),
    products: (products.resultList ?? []).map(({ id, productName }) => ({
      id,
      productName,
    })),
    domains: domains.resultList ?? [],
  };
});

resolver.define("getUserReport", async ({ payload }) => {
  const {
    accountId,
    name,
    email,
    division,
    siteIds = [],
    userStatus,
    orderNumber,
    noCOS = false,
    page = 0,
    size = 20,
  } = payload || {};

  const body = await callAip("/user-report", {
    siteId: siteIds.join(","),
    publicName: name,
    accountId,
    emailAddress: email,
    orderNumber,
    divisionId: division,
    // 'All' sends no active parameter
    active:
      userStatus === "Active"
        ? true
        : userStatus === "Inactive"
          ? false
          : undefined,
    noCOS,
    page,
    size,
  });
  return { rows: body.resultList ?? [], totalRecords: body.totalRecords ?? 0 };
});

resolver.define("getUserReportSites", async ({ payload }) => {
  const body = await callAip("/user-report/site", {
    divisionId: payload?.divisionId,
  });
  return (body.resultList ?? []).map(({ id, name }) => ({ id, name }));
});

resolver.define("getUserReportDivisions", async () => {
  const body = await callAip("/division");
  return (body.resultList ?? [])
    .map(({ id, divisionName }) => ({ id, divisionName }))
    .sort((a, b) => a.divisionName.localeCompare(b.divisionName));
});

resolver.define("getUserDataSnapshot", async ({ payload }) => {
  const { division = "", siteUrl = "", startDate, endDate } = payload || {};
  const filter = { division, siteUrl, startDate, endDate };
  const [trend, breakdown] = await Promise.all([
    callAip("/user-data/snapshot", {}, { method: "POST", body: filter }),
    callAip(
      "/user-data/snapshot/breakdown",
      {},
      { method: "POST", body: filter },
    ),
  ]);
  return {
    trend: trend.resultList?.[0] ?? null,
    breakdown: breakdown.resultList?.[0] ?? null,
  };
});

resolver.define("getUserDataSnapshotSiteUrls", async () => {
  const body = await callAip("/app/url");
  return body.resultList ?? [];
});

export const handler = resolver.getDefinitions();
