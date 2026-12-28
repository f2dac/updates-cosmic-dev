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
const modelsRoot = existsSync(path.resolve(staticRoot, "models"))
  ? path.resolve(staticRoot, "models")
  : path.resolve("public/models");

const port = Number(process.env.PORT ?? 3000);

interface ScoreRecord {
  id: string;
  name: string;
  score: number;
  planetId: string;
  planetName: string;
  difficulty: "easy" | "medium" | "hard";
  kills: number;
  bossesDefeated: number;
  wave: number;
  createdAt: string;
}

const leaderboard: ScoreRecord[] = [
  {
    id: "seed-1",
    name: "COMMANDER PIRAPAT",
    score: 12450,
    planetId: "security",
    planetName: "Neptune · AI Security",
    difficulty: "hard",
    kills: 24,
    bossesDefeated: 2,
    wave: 3,
    createdAt: "2026-12-25T10:00:00.000Z",
  },
  {
    id: "seed-2",
    name: "AURORA ACE",
    score: 7600,
    planetId: "aurora",
    planetName: "Mars · Aurora PCL",
    difficulty: "medium",
    kills: 15,
    bossesDefeated: 1,
    wave: 2,
    createdAt: "2026-12-25T09:30:00.000Z",
  },
  {
    id: "seed-3",
    name: "COSMIC ROOKIE",
    score: 3400,
    planetId: "projects",
    planetName: "Earth · Projects",
    difficulty: "easy",
    kills: 9,
    bossesDefeated: 1,
    wave: 2,
    createdAt: "2026-12-25T09:00:00.000Z",
  },
];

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
  .get("/api/scores", () => ({
    scores: [...leaderboard].sort((a, b) => b.score - a.score).slice(0, 25),
  }))
  .post(
    "/api/scores",
    ({ body }) => {
      const record: ScoreRecord = {
        id: `SCR-${Date.now().toString(36).toUpperCase()}`,
        name: body.name.trim().slice(0, 28) || "ANONYMOUS PILOT",
        score: Math.max(0, Math.round(body.score)),
        planetId: body.planetId,
        planetName: body.planetName,
        difficulty: body.difficulty,
        kills: Math.max(0, Math.round(body.kills)),
        bossesDefeated: Math.max(0, Math.round(body.bossesDefeated)),
        wave: Math.max(1, Math.round(body.wave)),
        createdAt: new Date().toISOString(),
      };
      leaderboard.push(record);
      leaderboard.sort((a, b) => b.score - a.score);
      if (leaderboard.length > 50) leaderboard.length = 50;
      return {
        ok: true,
        record,
        scores: leaderboard.slice(0, 25),
      };
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        score: t.Number(),
        planetId: t.String(),
        planetName: t.String(),
        difficulty: t.Union([t.Literal("easy"), t.Literal("medium"), t.Literal("hard")]),
        kills: t.Number(),
        bossesDefeated: t.Number(),
        wave: t.Number(),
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
    if (safeName.toLowerCase().endsWith(".pdf")) {
      set.headers["content-type"] = "application/pdf";
      set.headers["content-disposition"] = `inline; filename="${safeName}"`;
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
  .get("/models/:file", ({ params, set }) => {
    const safeName = path.basename(params.file);
    const filePath = path.join(modelsRoot, safeName);
    if (!existsSync(filePath)) {
      set.status = 404;
      return { error: "Model not found" };
    }
    if (safeName.toLowerCase().endsWith(".glb")) {
      set.headers["content-type"] = "model/gltf-binary";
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
