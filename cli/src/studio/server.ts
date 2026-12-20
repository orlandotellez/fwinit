/** Loopback HTTP server for the read-only studio: serves specs, skills, files and assets over GET/HEAD only. */
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import {
  createDesignRepo,
  buildDesignReport,
  readDesignGallery,
  readProjectDesignFile,
  DesignGalleryError,
  ProjectDesignPathError,
} from "./design.js";
import { listSkillFiles, readSkillFile, SkillFileError } from "./skill-files.js";
import { buildSpecsTree, readSpecAsset, readSpecFile, SpecPathError } from "./specs.js";
import { discoverSkills } from "./skills.js";
import type { SkillFileRef, StudioOpenOptions, StudioServer } from "./types.js";
import { renderStudioHtml } from "./ui/document.js";
import { openBrowser } from "./open-browser.js";

const HOST = "127.0.0.1";

const READ_ROUTES = new Set([
  "/",
  "/index.html",
  "/health",
  "/api/meta",
  "/api/skills",
  "/api/skills/files",
  "/api/skills/file",
  "/api/specs",
  "/api/specs/file",
  "/api/specs/asset",
  "/api/design",
  "/api/design/gallery",
]);

const LOOPBACK_HOSTNAMES = new Set(["127.0.0.1", "localhost", "[::1]"]);

function isAllowedHost(header: string | undefined, port: number): boolean {
  if (typeof header !== "string") return false;
  const value = header.trim().toLowerCase();
  if (value === "") return false;

  if (value.startsWith("[")) {
    const close = value.indexOf("]");
    if (close === -1) return false;
    const hostname = value.slice(0, close + 1);
    const rest = value.slice(close + 1);
    if (!LOOPBACK_HOSTNAMES.has(hostname)) return false;
    if (rest === "") return true;
    return rest.startsWith(":") && rest.slice(1) !== "" && rest.slice(1) === String(port);
  }

  const colon = value.lastIndexOf(":");
  const hostname = colon === -1 ? value : value.slice(0, colon);
  if (!LOOPBACK_HOSTNAMES.has(hostname)) return false;
  if (colon === -1) return true;
  const requestedPort = value.slice(colon + 1);
  return requestedPort !== "" && requestedPort === String(port);
}

const SECURITY_BASE_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
};

const SECURITY_HEADERS: Record<string, string> = {
  ...SECURITY_BASE_HEADERS,
  "Content-Security-Policy": [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data:",
    "style-src 'unsafe-inline'",
    "script-src 'unsafe-inline'",
    "connect-src 'self'",
    "frame-src 'self'",
  ].join("; "),
};

const GALLERY_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

const PROJECT_DESIGN_CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

const SPEC_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  outside: 403,
  missing: 404,
  unsupported: 415,
};

const PROJECT_DESIGN_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  outside: 403,
  missing: 404,
  unsupported: 415,
};

const SKILL_ERROR_STATUS = SPEC_ERROR_STATUS;

const DESIGN_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  missing: 404,
};

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendHtml(response: ServerResponse, html: string): void {
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(html),
    "Cache-Control": "no-store",
  });
  response.end(html);
}

function sendGalleryHtml(response: ServerResponse, html: string): void {
  const payload = Buffer.from(html, "utf8");
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Security-Policy": GALLERY_CSP,
    "X-Frame-Options": "SAMEORIGIN",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": payload.length,
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendAsset(
  response: ServerResponse,
  asset: { contentType: string; data: Uint8Array }
): void {
  const payload = Buffer.from(asset.data);
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": asset.contentType,
    "Content-Length": payload.length,
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendProjectDesignFile(
  response: ServerResponse,
  file: { contentType: string; html: boolean; data: Uint8Array }
): void {
  const payload = Buffer.from(file.data);
  if (file.html) {
    response.writeHead(200, {
      ...SECURITY_BASE_HEADERS,
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": PROJECT_DESIGN_CSP,
      "Content-Type": file.contentType,
      "Content-Length": payload.length,
      "Cache-Control": "no-store",
    });
  } else {
    response.writeHead(200, {
      ...SECURITY_BASE_HEADERS,
      "Content-Type": file.contentType,
      "Content-Length": payload.length,
      "Cache-Control": "no-store",
    });
  }
  response.end(payload);
}

function sendText(response: ServerResponse, status: number, text: string): void {
  response.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    "Cache-Control": "no-store",
  });
  response.end(text);
}

/** Starts the read-only studio HTTP server on loopback. */
export async function startStudio(options: StudioOpenOptions = {}): Promise<StudioServer> {
  const projectRoot = resolve(options.projectRoot ?? process.cwd());
  const version = options.version ?? "0.0.0";
  const home = options.home;
  let listeningPort = options.port ?? 0;
  const designRepo = createDesignRepo();

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      if (response.headersSent) {
        response.end();
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`fwinit studio: ${message}\n`);
      sendJson(response, 500, { error: "No se pudo completar la solicitud." });
    });
  });

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const method = request.method ?? "GET";
    const hostPort = listeningPort || request.socket.localPort || 0;
    if (!isAllowedHost(request.headers.host, hostPort)) {
      sendJson(response, 403, { error: "Host no permitido." });
      return;
    }

    const url = new URL(request.url ?? "/", `http://${HOST}`);
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      sendJson(response, 400, { error: "Ruta inválida." });
      return;
    }

    const isRead = method === "GET" || method === "HEAD";
    if (!isRead) {
      if (READ_ROUTES.has(pathname) || pathname.startsWith("/design-project/")) {
        response.setHeader("Allow", "GET, HEAD");
        sendJson(response, 405, { error: "Método no permitido." });
        return;
      }
      sendText(response, 404, "Not found");
      return;
    }

    if (pathname === "/" || pathname === "/index.html") {
      sendHtml(
        response,
        renderStudioHtml({
          version,
          projectRoot,
          home: home ?? process.env.HOME ?? "",
        })
      );
      return;
    }

    if (pathname === "/health") {
      sendJson(response, 200, { ok: true, projectRoot });
      return;
    }

    if (pathname === "/api/meta") {
      sendJson(response, 200, {
        version,
        projectRoot,
        home: home ?? process.env.HOME ?? "",
        platform: process.platform,
      });
      return;
    }

    if (pathname === "/api/skills") {
      sendJson(response, 200, await discoverSkills({ projectRoot, home }));
      return;
    }

    if (pathname === "/api/skills/files" || pathname === "/api/skills/file") {
      const wantsFile = pathname === "/api/skills/file";
      const target = url.searchParams.get("target");
      const scope = url.searchParams.get("scope");
      const name = url.searchParams.get("name");
      if (!target || !scope || !name) {
        sendJson(response, 400, { error: "Faltan los parámetros target, scope y name." });
        return;
      }
      const ref: SkillFileRef = {
        target: target as SkillFileRef["target"],
        scope: scope as SkillFileRef["scope"],
        name,
      };
      const relativePath = wantsFile ? url.searchParams.get("path") : null;
      if (wantsFile && !relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }

      try {
        const context = { projectRoot, home };
        sendJson(
          response,
          200,
          wantsFile
            ? await readSkillFile(context, ref, relativePath as string)
            : await listSkillFiles(context, ref)
        );
      } catch (error) {
        if (error instanceof SkillFileError) {
          sendJson(response, SKILL_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/specs") {
      sendJson(response, 200, await buildSpecsTree(projectRoot));
      return;
    }

    if (pathname === "/api/specs/asset") {
      const relativePath = url.searchParams.get("path");
      if (!relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }
      const specsRoot = join(projectRoot, "specs");
      try {
        sendAsset(response, await readSpecAsset({ specsRoot, projectRoot }, relativePath));
      } catch (error) {
        if (error instanceof SpecPathError) {
          sendJson(response, SPEC_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/specs/file") {
      const relativePath = url.searchParams.get("path");
      if (!relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }
      const specsRoot = join(projectRoot, "specs");
      try {
        const file = await readSpecFile({ specsRoot, projectRoot }, relativePath);
        sendJson(response, 200, file);
      } catch (error) {
        if (error instanceof SpecPathError) {
          sendJson(response, SPEC_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/design") {
      const resolved = await designRepo.resolve();
      const report = await buildDesignReport(
        resolved.repoRoot,
        resolved.reason ?? undefined,
        projectRoot
      );
      sendJson(response, 200, report);
      return;
    }

    if (pathname === "/api/design/gallery") {
      const system = url.searchParams.get("system");
      if (!system) {
        sendJson(response, 400, { error: "Falta el parámetro system." });
        return;
      }
      const resolved = await designRepo.resolve();
      if (resolved.repoRoot === null) {
        sendJson(response, 404, {
          error: resolved.reason ?? "Los sistemas de diseño no están disponibles.",
          code: "missing",
        });
        return;
      }
      try {
        const html = await readDesignGallery(resolved.repoRoot, system);
        sendGalleryHtml(response, html);
      } catch (error) {
        if (error instanceof DesignGalleryError) {
          sendJson(response, DESIGN_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname.startsWith("/design-project/")) {
      const remainder = pathname.slice("/design-project/".length);
      const slash = remainder.indexOf("/");
      if (slash <= 0) {
        sendText(response, 404, "Not found");
        return;
      }
      const systemId = remainder.slice(0, slash);
      const rest = remainder.slice(slash + 1);
      try {
        const file = await readProjectDesignFile(projectRoot, systemId, rest);
        sendProjectDesignFile(response, file);
      } catch (error) {
        if (error instanceof ProjectDesignPathError) {
          sendJson(response, PROJECT_DESIGN_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    sendText(response, 404, "Not found");
  }

  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: Error): void => {
      server.off("listening", onListening);
      rejectListen(error);
    };
    const onListening = (): void => {
      server.off("error", onError);
      resolveListen();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(options.port ?? 0, HOST);
  });

  const address = server.address() as AddressInfo | null;
  const port = address?.port ?? 0;
  listeningPort = port;
  const url = `http://${HOST}:${port}`;

  const opened = options.open === false ? false : openBrowser(url);
  void opened;

  let closing: Promise<void> | null = null;

  return {
    address: { url, host: HOST, port },
    close: () => {
      if (!closing) {
        closing = (async () => {
          await new Promise<void>((resolveClose) => {
            server.close(() => resolveClose());
            server.closeAllConnections?.();
          });
          await designRepo.close();
        })();
      }
      return closing;
    },
  };
}
