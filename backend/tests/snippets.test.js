const request = require("supertest");
const app = require("../src/app");
const pool = require("../src/config/db");

const stamp = Date.now();
const userA = { name: "User A", email: `a_${stamp}@example.com`, password: "secret123" };
const userB = { name: "User B", email: `b_${stamp}@example.com`, password: "secret123" };

let tokenA;
let tokenB;
let snippetId;
let shareId;

const authA = () => ({ Authorization: `Bearer ${tokenA}` });
const authB = () => ({ Authorization: `Bearer ${tokenB}` });

beforeAll(async () => {
  await pool.query("DELETE FROM users");

  await request(app).post("/api/auth/signup").send(userA);
  await request(app).post("/api/auth/signup").send(userB);

  const a = await request(app)
    .post("/api/auth/login")
    .send({ email: userA.email, password: userA.password });
  tokenA = a.body.token;

  const b = await request(app)
    .post("/api/auth/login")
    .send({ email: userB.email, password: userB.password });
  tokenB = b.body.token;
});

afterAll(async () => {
  await pool.end();
});

describe("Snippet API", () => {
  test("rejects requests without a token", async () => {
    const res = await request(app).get("/api/snippets");
    expect(res.statusCode).toBe(401);
  });

  test("create rejects missing title", async () => {
    const res = await request(app)
      .post("/api/snippets")
      .set(authA())
      .send({ content: "print(1)" });
    expect(res.statusCode).toBe(400);
  });

  test("create rejects invalid expires_in_hours", async () => {
    const res = await request(app)
      .post("/api/snippets")
      .set(authA())
      .send({ title: "Bad", content: "x", expires_in_hours: 0 });
    expect(res.statusCode).toBe(400);
  });

  test("create trims the title and returns a share id", async () => {
    const res = await request(app)
      .post("/api/snippets")
      .set(authA())
      .send({ title: "  My snippet  ", content: "print(1)", language: "python" });
    expect(res.statusCode).toBe(201);
    expect(res.body.snippet.title).toBe("My snippet");
    expect(res.body.snippet.share_id).toHaveLength(12);
    snippetId = res.body.snippet.id;
    shareId = res.body.snippet.share_id;
  });

  test("list returns only my snippets", async () => {
    const resA = await request(app).get("/api/snippets").set(authA());
    expect(resA.statusCode).toBe(200);
    expect(resA.body.count).toBe(1);

    const resB = await request(app).get("/api/snippets").set(authB());
    expect(resB.body.count).toBe(0);
  });

  test("view returns my snippet", async () => {
    const res = await request(app).get(`/api/snippets/${snippetId}`).set(authA());
    expect(res.statusCode).toBe(200);
    expect(res.body.snippet.content).toBe("print(1)");
  });

  test("another user cannot view, edit or delete my snippet", async () => {
    const view = await request(app).get(`/api/snippets/${snippetId}`).set(authB());
    expect(view.statusCode).toBe(404);

    const edit = await request(app)
      .put(`/api/snippets/${snippetId}`)
      .set(authB())
      .send({ content: "hacked" });
    expect(edit.statusCode).toBe(404);

    const del = await request(app).delete(`/api/snippets/${snippetId}`).set(authB());
    expect(del.statusCode).toBe(404);
  });

  test("private snippet is not available by share link", async () => {
    const res = await request(app).get(`/api/share/${shareId}`);
    expect(res.statusCode).toBe(404);
  });

  test("editing content saves a version", async () => {
    const res = await request(app)
      .put(`/api/snippets/${snippetId}`)
      .set(authA())
      .send({ content: "print(2)" });
    expect(res.statusCode).toBe(200);
    expect(res.body.saved_version).toBe(1);
  });

  test("changing only visibility does not save a version", async () => {
    const res = await request(app)
      .put(`/api/snippets/${snippetId}`)
      .set(authA())
      .send({ is_public: true });
    expect(res.statusCode).toBe(200);
    expect(res.body.saved_version).toBeNull();
  });

  test("public snippet is available by share link without login", async () => {
    const res = await request(app).get(`/api/share/${shareId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.snippet.author).toBe("User A");
    expect(res.body.snippet.email).toBeUndefined();
  });

  test("version list and version view work", async () => {
    const list = await request(app)
      .get(`/api/snippets/${snippetId}/versions`)
      .set(authA());
    expect(list.statusCode).toBe(200);
    expect(list.body.count).toBe(1);

    const one = await request(app)
      .get(`/api/snippets/${snippetId}/versions/1`)
      .set(authA());
    expect(one.statusCode).toBe(200);
    expect(one.body.version.content).toBe("print(1)");
  });

  test("another user cannot see my versions", async () => {
    const res = await request(app)
      .get(`/api/snippets/${snippetId}/versions`)
      .set(authB());
    expect(res.statusCode).toBe(404);
  });

  test("restore brings back the old content and keeps the current one", async () => {
    const res = await request(app)
      .post(`/api/snippets/${snippetId}/versions/1/restore`)
      .set(authA());
    expect(res.statusCode).toBe(200);
    expect(res.body.saved_version).toBe(2);

    const check = await request(app).get(`/api/snippets/${snippetId}`).set(authA());
    expect(check.body.snippet.content).toBe("print(1)");
  });

  test("a missing version returns 404", async () => {
    const res = await request(app)
      .get(`/api/snippets/${snippetId}/versions/99`)
      .set(authA());
    expect(res.statusCode).toBe(404);
  });

  test("expired snippets are hidden from the share link", async () => {
    await pool.query(
      "UPDATE snippets SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = ?",
      [snippetId]
    );
    const res = await request(app).get(`/api/share/${shareId}`);
    expect(res.statusCode).toBe(404);
  });

  test("owner can delete the snippet", async () => {
    const del = await request(app).delete(`/api/snippets/${snippetId}`).set(authA());
    expect(del.statusCode).toBe(200);

    const again = await request(app).get(`/api/snippets/${snippetId}`).set(authA());
    expect(again.statusCode).toBe(404);
  });
});