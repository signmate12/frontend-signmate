export type Profile = {
  id: string;
  name: string;
  username: string;
  email: string;
  roles: string[];
  emailVerified: boolean;
  imageUrl?: string | null;
  primaryRole?: string;
  accountStatus?: string;
  createdAt?: string | null;
  profilePreferences?: Record<string, unknown>;
};

type ProfilePayload = Partial<Profile> & {
  email_verified?: boolean;
  image_url?: string | null;
  primary_role?: string;
  account_status?: string;
  created_at?: string | null;
  profile_preferences?: Record<string, unknown>;
};

type ProfileResponsePayload = ProfilePayload | { data?: ProfilePayload; detail?: string; message?: string };

type Fetcher = typeof fetch;

function profileUrl(baseUrl: string) {
  return baseUrl.replace(/\/$/, "") + "/api/v1/me";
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
    primaryRole: payload.primaryRole ?? payload.primary_role ?? "user",
    accountStatus: payload.accountStatus ?? payload.account_status ?? "ACTIVE",
    createdAt: payload.createdAt ?? payload.created_at ?? null,
    profilePreferences: payload.profilePreferences ?? payload.profile_preferences ?? {},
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