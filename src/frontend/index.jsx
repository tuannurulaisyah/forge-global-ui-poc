import React, { useEffect, useState } from "react";
import ForgeReconciler from "@forge/react";
import { view } from "@forge/bridge";
import {
  Global,
  Sidebar,
  LinkMenuItem,
  ExpandableMenuItem,
  Main,
} from "@forge/react/global";
import AipPage from "./pages/aipUserLoginReport";
import FirstMenu from "./pages/aipUserReport";
import AipUserDataSnapshot from "./pages/aipUserDataSnapshot";
import Home from "./pages/home";

const ROUTES = [
  { path: "home", component: Home },
  { path: "aipUserDataSnapshot", component: AipUserDataSnapshot },
  { path: "aipUserLoginReport", component: AipPage },
  { path: "aipUserReport", component: FirstMenu },
];

const usePathname = () => {
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    let unlisten;
    view.createHistory().then((history) => {
      setPathname(history.location.pathname);
      // history v5 passes { location }, older versions pass the location itself
      unlisten = history.listen((update) =>
        setPathname((update.location ?? update).pathname),
      );
    });
    return () => unlisten?.();
  }, []);

  return pathname;
};

const App = () => {
  const pathname = usePathname().replace(/\/+$/, "");
  const Page =
    ROUTES.find((route) => pathname.endsWith(route.path))?.component ?? Home;

  return (
    <Global>
      <Sidebar forYouMenuItem={false}>
        <LinkMenuItem label="Home" href="home" />        <ExpandableMenuItem label="AIP">
          <LinkMenuItem label="User Log In Report" href="aipUserLoginReport" />
          <LinkMenuItem label="User Report" href="aipUserReport" />
        </ExpandableMenuItem>
        <LinkMenuItem
          label="Custom UI AIP User Data Snapshot"
          href="aipUserDataSnapshot"
        />
      </Sidebar>
      <Main>
        <Page />
      </Main>
    </Global>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
