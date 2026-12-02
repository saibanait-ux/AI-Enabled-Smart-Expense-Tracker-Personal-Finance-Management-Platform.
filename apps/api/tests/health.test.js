const request = require("supertest");
const app = require("../src/app");

describe("API health endpoint", () => {
  it("returns API health status", async () => {
    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("ok");
  });
});
