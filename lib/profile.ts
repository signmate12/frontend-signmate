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
  suspensionReason?: string | null;
};

type ProfilePayload = Partial<Profile> & {
  email_verified?: boolean;
  image_url?: string | null;
  primary_role?: string;
  account_status?: string;
  created_at?: string | null;
  profile_preferences?: Record<string, unknown>;
  suspension_reason?: string | null;
};

type ProfileResponsePayload = ProfilePayload | { data?: ProfilePayload; detail?: string; message?: string };

type Fetcher = typeof fetch;

export class ProfileApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ProfileApiError";
  }
}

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
    suspensionReason:
      payload.suspensionReason ??
      payload.suspension_reason ??
      ((payload.profilePreferences ?? payload.profile_preferences)?.suspension_reason as string | undefined) ??
      null,
  };
}

async function readProfileResponse(response: Response): Promise<Profile> {
  const payload = (await response.json()) as ProfileResponsePayload;
  if (!response.ok) {
    throw new ProfileApiError(
      ("detail" in payload && payload.detail) ||
        ("message" in payload && payload.message) ||
        "Profile request failed",
      response.status,
    );
  }

  const data = ("data" in payload && payload.data ? payload.data : payload) as ProfilePayload;
  return normalizeProfile(data);
}

export type UpdateProfileParams = {
  displayName?: string;
  phoneNumber?: string;
  organization?: string;
  preferredLanguage?: string;
  username?: string;
  image?: File;
};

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
  params: string | UpdateProfileParams,
  legacyImage?: File,
  fetcher: Fetcher = fetch,
): Promise<Profile> {
  const body = new FormData();
  if (typeof params === "string") {
    body.set("display_name", params);
    if (legacyImage) body.set("image", legacyImage);
  } else {
    if (params.displayName) body.set("display_name", params.displayName);
    if (params.phoneNumber !== undefined) body.set("phone_number", params.phoneNumber);
    if (params.organization !== undefined) body.set("organization", params.organization);
    if (params.preferredLanguage !== undefined) body.set("preferred_language", params.preferredLanguage);
    if (params.username !== undefined) body.set("username", params.username);
    if (params.image) body.set("image", params.image);
  }

  const response = await fetcher(profileUrl(baseUrl), {
    method: "PATCH",
    headers: { Authorization: "Bearer " + accessToken },
    body,
  });
  return readProfileResponse(response);
}
