export type Profile = {
  id: string;
  name: string;
  username: string;
  email: string;
  roles: string[];
  emailVerified: boolean;
  imageUrl?: string | null;
};

type ProfilePayload = Partial<Profile> & {
  email_verified?: boolean;
  image_url?: string | null;
};

type ProfileResponsePayload = ProfilePayload | { data?: ProfilePayload; detail?: string; message?: string };

type Fetcher = typeof fetch;

function profileUrl(baseUrl: string) {
  return baseUrl.replace(/\/$/, "") + "/api/v1/me/profile";
}

function normalizeProfile(payload: ProfilePayload): Profile {
  return {
    id: payload.id ?? "",
    name: payload.name ?? "",
    username: payload.username ?? "",
    email: payload.email ?? "",
    roles: payload.roles ?? [],
    emailVerified: payload.emailVerified ?? payload.email_verified ?? false,
    imageUrl: payload.imageUrl ?? payload.image_url ?? null,
  };
}

async function readProfileResponse(response: Response): Promise<Profile> {
  const payload = (await response.json()) as ProfileResponsePayload;
  if (!response.ok) {
    throw new Error(
      ("detail" in payload && payload.detail) ||
        ("message" in payload && payload.message) ||
        "Profile request failed",
    );
  }

  const data = ("data" in payload && payload.data ? payload.data : payload) as ProfilePayload;
  return normalizeProfile(data);
}

export async function getMyProfile(baseUrl: string, accessToken: string, fetcher: Fetcher = fetch): Promise<Profile> {
  const response = await fetcher(profileUrl(baseUrl), {
    method: "GET",
    headers: { Authorization: "Bearer " + accessToken },
    cache: "no-store",
  });
  return readProfileResponse(response);
}

export async function updateMyProfile(
  baseUrl: string,
  accessToken: string,
  displayName: string,
  image?: File,
  fetcher: Fetcher = fetch,
): Promise<Profile> {
  const body = new FormData();
  body.set("display_name", displayName);
  if (image) body.set("image", image);

  const response = await fetcher(profileUrl(baseUrl), {
    method: "PATCH",
    headers: { Authorization: "Bearer " + accessToken },
    body,
  });
  return readProfileResponse(response);
}