import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("Contact API Route (/api/contact)", () => {
  it("successfully processes valid contact submission with full email", async () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "test@example.com",
        subject: "Question about SignMate",
        message: "Hello team, I love the project!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.data.name).toBe("Test User");
    expect(data.data.email).toBe("test@example.com");
    expect(data.data.subject).toBe("Question about SignMate");
    expect(data.data.message).toBe("Hello team, I love the project!");
  });

  it("successfully normalizes and processes test handle email (e.g. 'we')", async () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "sd",
        email: "we",
        subject: "Question about SignMate",
        message: "we",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.data.name).toBe("sd");
    expect(data.data.email).toBe("we@contact.signmate.app");
    expect(data.data.subject).toBe("Question about SignMate");
    expect(data.data.message).toBe("we");
  });

  it("rejects submission when name is missing", async () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "",
        email: "we@example.com",
        subject: "Question",
        message: "Hello",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe("Name is required");
  });

  it("rejects submission when message is missing", async () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test",
        email: "test@example.com",
        subject: "Question",
        message: "",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe("Message content is required");
  });
});
