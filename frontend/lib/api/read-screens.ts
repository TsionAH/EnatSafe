import { ApiClientError } from "./client.ts";
import { getContacts, getProfile, getSupport } from "./resources.ts";
import type {
  DemoContactsResponse,
  DemoProfileResponse,
  SupportDirectoryResponse,
} from "./types.ts";

export type ReadScreenResult<T> =
  | { status: "ok"; data: T }
  | { status: "error"; message: string };

const DEFAULT_UNAVAILABLE =
  "The demo service is unavailable right now. No demonstration data is shown.";

export function readScreenErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return DEFAULT_UNAVAILABLE;
}

export async function loadProfileScreen(
  fetcher: typeof getProfile = getProfile,
): Promise<ReadScreenResult<DemoProfileResponse>> {
  try {
    const data = await fetcher();
    return { status: "ok", data };
  } catch (error) {
    return { status: "error", message: readScreenErrorMessage(error) };
  }
}

export async function loadContactsScreen(
  fetcher: typeof getContacts = getContacts,
): Promise<ReadScreenResult<DemoContactsResponse>> {
  try {
    const data = await fetcher();
    return { status: "ok", data };
  } catch (error) {
    return { status: "error", message: readScreenErrorMessage(error) };
  }
}

export async function loadSupportScreen(
  fetcher: typeof getSupport = getSupport,
): Promise<ReadScreenResult<SupportDirectoryResponse>> {
  try {
    const data = await fetcher();
    return { status: "ok", data };
  } catch (error) {
    return { status: "error", message: readScreenErrorMessage(error) };
  }
}
