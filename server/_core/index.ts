/*!
 * Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { publicPlatformScript } from "./publicConfig";
import { serveStatic, setupVite } from "./vite";
import { ensureAngadiDatabase } from "../angadi-db";
import { createApiV1Router } from "../api-v1";
import { createExtensionRouter, startExtensionWorker } from "../extensions";
import { storefrontRouter } from "../storefront-ssr";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Built-By", "mydesignnexus");
    next();
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });
  const database = await ensureAngadiDatabase();
  app.get("/api/health", (_req, res) =>
    res.status(database.ready ? 200 : 503).json({
      status: database.ready ? "ok" : "degraded",
      database: database.ready,
    })
  );
  app.use("/api/v1", createExtensionRouter());
  app.use("/api/v1", createApiV1Router());
  app.use(storefrontRouter);
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => {
    console.info(
      "Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/"
    );
    console.log(`Server listening on port ${port}`);
    if (database.ready)
      void startExtensionWorker().catch(error =>
        console.error("[jobs] worker startup failed:", error)
      );
  });
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
