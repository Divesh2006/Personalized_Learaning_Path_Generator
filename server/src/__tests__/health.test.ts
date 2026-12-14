import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { HealthResponseSchema } from "../schemas/index.js";

describe("GET /api/health", () => {
  it("returns ok health status matching shared schema and sets security headers", async () => {
    const app = createApp({ clientOrigins: ["http://localhost:5173"] });
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");

    const parsed = HealthResponseSchema.parse(res.body);
    expect(parsed.status).toBe("ok");
    expect(parsed.version).toBe("1.0.0");
  });

  it("allows configured origin and rejects disallowed CORS origins", async () => {
    const app = createApp({ clientOrigins: ["http://localhost:5173"] });

    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );

    const blocked = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blocked.status).toBe(403);
  });

  it("rejects request bodies larger than 16kb", async () => {
    const app = createApp();
    const oversized = { data: "x".repeat(20 * 1024) };

    const res = await request(app)
      .post("/api/health")
      .send(oversized)
      .set("Content-Type", "application/json");

    expect(res.status).toBe(413);
  });
});
