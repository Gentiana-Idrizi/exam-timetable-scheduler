import type {
  AuthResponse,
  AuthUser,
  Batch,
  BenchmarkResponse,
  DataSummary,
  GraphResponse,
  Health,
  Holiday,
  ProfileInput,
  PublishedResponse,
  ImportReport,
  ScheduleDetail,
  ScheduleSummary,
  SolveParams,
  SolveResponse,
  Algorithm,
} from "./types";
import { t, tr } from "../i18n";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly data: unknown = null,
  ) {
    super(tr(message));
  }
}

const TOKEN_KEY = "ets.token";
let token: string | null = readToken();
let onUnauthorized: (() => void) | null = null;

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(value: string | null) {
  token = value;
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
  }
}

export function getToken() {
  return token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

const OFFLINE = t("Serveri nuk përgjigjet. A është nisur backend-i (composer serve)?");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body && !(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
  } catch {
    throw new ApiError(OFFLINE, 0);
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError(response.status >= 500 ? OFFLINE : t("Përgjigje e pavlefshme nga serveri."), response.status);
  }

  if (!response.ok) {
    const body = data as { error?: string; message?: string } | null;
    if (response.status === 401 && token && !path.startsWith("/api/auth/")) onUnauthorized?.();
    const message = body?.error ?? t("Gabim i panjohur.");
    throw new ApiError(body?.message ? `${message} ${body.message}` : message, response.status, data);
  }
  return data as T;
}

const post = (body?: unknown): RequestInit => ({ method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  health: () => request<Health>("/api/health"),

  login: (email: string, password: string) => request<AuthResponse>("/api/auth/login", post({ email, password })),
  register: (data: { email: string; password: string; name: string; studentCode?: string }) =>
    request<AuthResponse>("/api/auth/register", post(data)),
  me: () => request<{ user: AuthUser }>("/api/auth/me"),
  profile: () => request<{ profile: AuthUser }>("/api/auth/profile"),
  updateProfile: (data: ProfileInput) => request<{ profile: AuthUser; user: AuthUser }>("/api/auth/profile", post(data)),

  dataSummary: () => request<DataSummary>("/api/data/summary"),
  importCsv: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ batch: Batch; report: ImportReport }>("/api/data/import", { method: "POST", body: form });
  },
  generateData: (params: Omit<SolveParams, "startDate">) =>
    request<{ batch: Batch; params: SolveParams }>("/api/data/generate", post(params)),
  deleteBatch: (id: number) => request<{ deleted: boolean }>(`/api/data/batches/${id}`, { method: "DELETE" }),
  deleteAllData: () => request<{ deleted: number }>("/api/data/all", { method: "DELETE" }),
  dataGraph: (startDate?: string) =>
    request<GraphResponse>(`/api/data/graph${startDate ? `?startDate=${encodeURIComponent(startDate)}` : ""}`),

  schedules: () => request<{ schedules: ScheduleSummary[]; activeBatchId: number | null }>("/api/schedules"),
  createSchedule: (body: {
    startDate: string;
    times: string[];
    skipWeekends: boolean;
    algorithm: Algorithm;
    excludedDates: string[];
    onePerDay: boolean;
  }) =>
    request<{ schedule: ScheduleDetail }>("/api/schedules", post(body)),
  schedule: (id: number) => request<{ schedule: ScheduleDetail }>(`/api/schedules/${id}`),
  deleteSchedule: (id: number) => request<{ deleted: boolean }>(`/api/schedules/${id}`, { method: "DELETE" }),
  deleteAllDrafts: () => request<{ deleted: number }>("/api/schedules/drafts", { method: "DELETE" }),
  publishSchedule: (id: number) => request<{ schedule: ScheduleDetail }>(`/api/schedules/${id}/publish`, post()),
  unpublishSchedule: (id: number) => request<{ schedule: ScheduleDetail }>(`/api/schedules/${id}/unpublish`, post()),
  publishedSchedule: () => request<PublishedResponse>("/api/schedules/published"),
  holidays: (year: number) => request<{ year: number; holidays: Holiday[] }>(`/api/schedules/holidays?year=${year}`),

  benchmark: (scenarios: { courses: number; students: number }[], repeats: number) =>
    request<BenchmarkResponse>("/api/benchmark", post({ scenarios, repeats })),
  solveDemo: (params: SolveParams) => request<SolveResponse>("/api/demo/solve", post(params)),
};
