const express = require("express");
const next = require("next");
const { loadEnvConfig } = require("@next/env");
const { createApi } = require("./api");

const dev = process.env.NODE_ENV !== "production";
loadEnvConfig(process.cwd(), dev);
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || "0.0.0.0";

async function start() {
  const api = await createApi();
  const frontend = next({ dev, hostname, port, turbopack: dev });
  await frontend.prepare();
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", api);
  const handle = frontend.getRequestHandler();
  app.use((req, res) => handle(req, res));
  const server = app.listen(port, hostname);
  server.once("listening", () => console.log(`Kirana listening on port ${port}`));
  server.once("error", (error) => {
    console.error("Kirana could not listen:", error.message);
    process.exit(1);
  });
}

start().catch((error) => {
  console.error("Kirana startup failed:", error.message);
  process.exit(1);
});
