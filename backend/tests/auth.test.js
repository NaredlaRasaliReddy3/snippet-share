const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

const email = `jest_${Date.now()}@example.com`;
const password = "secret123";
let token;

beforeAll(async () => {
  await pool.query("DELETE FROM users");
});

afterAll(async () => {
  await pool.end();
});

describe("Auth API", () => {
  test("health check returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("signup creates a user", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Jest User", email, password });
    expect(res.statusCode).toBe(201);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test("signup rejects a duplicate email", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Jest User", email, password });
    expect(res.statusCode).toBe(409);
  });

  test("signup rejects a short password", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Short", email: "short@example.com", password: "123" });
    expect(res.statusCode).toBe(400);
  });

  test("signup rejects missing fields", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "nofields@example.com" });
    expect(res.statusCode).toBe(400);
  });

  test("login returns a token", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  test("login rejects a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "wrongpass" });
    expect(res.statusCode).toBe(401);
  });

  test("login rejects an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password });
    expect(res.statusCode).toBe(401);
  });

  test("me requires a token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.statusCode).toBe(401);
  });

  test("me returns the profile with a valid token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe(email);
  });

  test("me rejects a fake token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer abc123");
    expect(res.statusCode).toBe(401);
  });
});