import React from "react";
import { Box, Heading, xcss } from "@forge/react";

const mainContainer = xcss({
  width: "100%",
  paddingBlock: "space.200",
  paddingInline: "space.400",
});

const Home = () => (
  <Box xcss={mainContainer}>
    <Heading>Home</Heading>
  </Box>
);

export default Home;
