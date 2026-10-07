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
  suspensionReason: null,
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

  it("updates username, phone number, organization, and preferred language with UpdateProfileParams", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(profile), { status: 200 }));

    await expect(
      updateMyProfile("http://localhost:8000", "access-token", {
        displayName: "Ada Lovelace",
        username: "ada_lovelace",
        phoneNumber: "+855 12 345 678",
        organization: "SignMate Lab",
        preferredLanguage: "km-KH",
      }, undefined, fetcher)
    ).resolves.toEqual(profile);

    const [, request] = fetcher.mock.calls[0];
    expect(request.body).toBeInstanceOf(FormData);
    const body = request.body as FormData;
    expect(body.get("display_name")).toBe("Ada Lovelace");
    expect(body.get("username")).toBe("ada_lovelace");
    expect(body.get("phone_number")).toBe("+855 12 345 678");
    expect(body.get("organization")).toBe("SignMate Lab");
    expect(body.get("preferred_language")).toBe("km-KH");
  });

  it("surfaces API error details", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "Profile update failed" }), { status: 422 }));

    await expect(getMyProfile("http://localhost:8000", "access-token", fetcher)).rejects.toThrow("Profile update failed");
  });
});
