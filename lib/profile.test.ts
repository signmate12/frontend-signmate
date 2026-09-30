import { describe, expect, it, vi } from "vitest";

import { getMyProfile, updateMyProfile, type Profile } from "./profile";

const profile: Profile = {
  id: "user-1",
  name: "Ada Lovelace",
  username: "ada",
  email: "ada@example.com",
  roles: ["user"],
  emailVerified: true,
  imageUrl: "https://cdn.example.com/ada.png",
  primaryRole: "user",
  accountStatus: "ACTIVE",
  createdAt: "2026-09-01T12:00:00Z",
  profilePreferences: {},
};

describe("profile API", () => {
  it("loads the authenticated user's canonical profile", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(profile), { status: 200 }));

    await expect(getMyProfile("http://localhost:8000", "access-token", fetcher)).resolves.toEqual(profile);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/me",
      expect.objectContaining({ headers: { Authorization: "Bearer access-token" } }),
    );
  });

  it("updates the display name and optional image as multipart form data", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(profile), { status: 200 }));
    const image = new File(["image"], "profile.png", { type: "image/png" });

    await expect(updateMyProfile("http://localhost:8000", "access-token", "Ada Lovelace", image, fetcher)).resolves.toEqual(profile);

    const [, request] = fetcher.mock.calls[0];
    expect(request).toEqual(expect.objectContaining({
      method: "PATCH",
      headers: { Authorization: "Bearer access-token" },
    }));
    expect(request.body).toBeInstanceOf(FormData);
    expect((request.body as FormData).get("display_name")).toBe("Ada Lovelace");
    expect((request.body as FormData).get("image")).toBe(image);
  });

  it("surfaces API error details", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "Profile update failed" }), { status: 422 }));

    await expect(getMyProfile("http://localhost:8000", "access-token", fetcher)).rejects.toThrow("Profile update failed");
  });
});
