import { Elysia, t } from "elysia";
import { staticPlugin } from "@elysia/static";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  PROFILE,
  AISEC_CERTIFICATES,
  TOTAL_AISEC_HOURS,
  ADDITIONAL_CERTIFICATIONS,
  FLAGSHIP_PROJECTS,
  OPENSOURCE_PROJECTS,
  EXPERIENCE_TIMELINE,
  TECH_ARMORY,
  INDUSTRY_CLUSTERS,
} from "./data/profile.ts";

const isProd = process.env.NODE_ENV === "production";
const staticRoot = isProd ? "dist" : "public";
const assetsRoot = existsSync(path.resolve(staticRoot, "assets"))
  ? path.resolve(staticRoot, "assets")
  : path.resolve("public/assets");
const texturesRoot = existsSync(path.resolve(staticRoot, "textures"))
  ? path.resolve(staticRoot, "textures")
  : path.resolve("public/textures");

const port = Number(process.env.PORT ?? 3000);

const app = new Elysia()
  .get("/api/health", () => ({
    status: "ok",
    runtime: "Bun",
    bunVersion: Bun.version,
    framework: "ElysiaJS",
    mode: isProd ? "production" : "development",
    stack: ["Bun", "ElysiaJS", "Tailwind CSS v4", "Three.js", "React 19"],
    timestamp: new Date().toISOString(),
  }))
  .get("/api/profile", () => ({
    profile: PROFILE,
    certificates: AISEC_CERTIFICATES,
    totalAisecHours: TOTAL_AISEC_HOURS,
    additionalCertifications: ADDITIONAL_CERTIFICATIONS,
    flagshipProjects: FLAGSHIP_PROJECTS,
    openSourceProjects: OPENSOURCE_PROJECTS,
    experience: EXPERIENCE_TIMELINE,
    techArmory: TECH_ARMORY,
    industries: INDUSTRY_CLUSTERS,
  }))
  .get("/api/certificates", () => ({
    count: AISEC_CERTIFICATES.length,
    totalHours: TOTAL_AISEC_HOURS,
    certificates: AISEC_CERTIFICATES,
    additionalCertifications: ADDITIONAL_CERTIFICATIONS,
  }))
  .post(
    "/api/contact",
    ({ body }) => {
      const referenceId = `COSMIC-${Date.now().toString(36).toUpperCase()}`;
      return {
        ok: true,
        referenceId,
        receivedAt: new Date().toISOString(),
        summary: {
          name: body.name.trim(),
          email: body.email.trim(),
          topic: body.topic.trim() || "General Inquiry",
          messageLength: body.message.trim().length,
        },
        note: "Signal logged via ElysiaJS relay. You can also launch your email client directly for immediate delivery.",
      };
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        email: t.String({ minLength: 3 }),
        topic: t.String(),
        message: t.String({ minLength: 1 }),
      }),
    }
  )
  .get("/assets/:file", ({ params, set }) => {
    const safeName = path.basename(params.file);
    const filePath = path.join(assetsRoot, safeName);
    const file = Bun.file(filePath);
    if (!existsSync(filePath)) {
      set.status = 404;
      return { error: "Asset not found" };
    }
    return file;
  })
  .get("/textures/:file", ({ params, set }) => {
    const safeName = path.basename(params.file);
    const filePath = path.join(texturesRoot, safeName);
    if (!existsSync(filePath)) {
      set.status = 404;
      return { error: "Texture not found" };
    }
    set.headers["cache-control"] = "public, max-age=86400";
    return Bun.file(filePath);
  })
  .use(
    await staticPlugin({
      assets: staticRoot,
      prefix: "/",
      indexHTML: true,
      bunFullstack: !isProd,
    })
  )
  .listen(port);

console.log(
  `THECOSMIC.DEV (${isProd ? "prod" : "dev"}) running on http://localhost:${app.server?.port} · Bun ${Bun.version} · ElysiaJS`
);

export type App = typeof app;
