import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Connect, type Plugin } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

const markdownFiles = new Set([
  "article.md",
  "offline-first-through-listing-requests.md",
]);

function markdownApi(): Plugin {
  const handle: Connect.NextHandleFunction = (req, res, next) => {
    const url = req.url?.split("?")[0];
    if (url === "/favicon.ico") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (url !== "/api/markdown" || req.method !== "PUT") {
      next();
      return;
    }

    const chunks: Buffer[] = [];
    let size = 0;
    let tooLarge = false;

    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 2_000_000) {
        tooLarge = true;
        res.statusCode = 413;
        res.end();
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (tooLarge || res.writableEnded) return;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
          file?: unknown;
          markdown?: unknown;
        };
        if (
          typeof body.file !== "string" ||
          !markdownFiles.has(body.file) ||
          typeof body.markdown !== "string"
        ) {
          res.statusCode = 400;
          res.end("bad request");
          return;
        }
        fs.writeFileSync(path.join(root, body.file), body.markdown);
        res.statusCode = 204;
        res.end();
      } catch {
        res.statusCode = 400;
        res.end("bad request");
      }
    });
  };

  return {
    name: "markdown-api",
    configureServer(server) {
      server.middlewares.use(handle);
    },
    generateBundle() {
      for (const file of markdownFiles) {
        this.emitFile({
          type: "asset",
          fileName: file,
          source: fs.readFileSync(path.join(root, file)),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), markdownApi()],
  server: {
    watch: {
      ignored: ["**/*.md"],
    },
  },
  build: {
    rollupOptions: {
      input: {
        article: path.join(root, "article.html"),
        offline: path.join(root, "offline-first-through-listing-requests.html"),
      },
    },
  },
});
