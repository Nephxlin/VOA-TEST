import {
  DocumentData,
  EHRCreatePayload,
  EHRDetail,
  PaginatedEHRs,
  SessionDetail,
  SessionSummary,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

export function getWebSocketUrl(sessionId: string): string {
  return `${WS_BASE}/ws/transcription/${sessionId}/`;
}

export async function getSessions(): Promise<SessionSummary[]> {
  const res = await fetch(`${API_BASE}/api/sessions/`);
  if (!res.ok) throw new Error(`Failed to fetch sessions: ${res.status}`);
  return res.json();
}

export async function getSession(sessionId: string): Promise<SessionDetail> {
  const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/`);
  if (!res.ok) throw new Error(`Failed to fetch session: ${res.status}`);
  return res.json();
}

// --- EHR API ---

export async function getEHRs(
  offset = 0,
  limit = 20
): Promise<PaginatedEHRs> {
  const res = await fetch(
    `${API_BASE}/api/ehrs/?offset=${offset}&limit=${limit}`
  );
  if (!res.ok) throw new Error(`Failed to fetch EHRs: ${res.status}`);
  return res.json();
}

export async function getEHR(id: string): Promise<EHRDetail> {
  const res = await fetch(`${API_BASE}/api/ehrs/${id}/`);
  if (!res.ok) throw new Error(`Failed to fetch EHR: ${res.status}`);
  return res.json();
}

export async function createEHR(data: EHRCreatePayload): Promise<EHRDetail> {
  const res = await fetch(`${API_BASE}/api/ehrs/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to create EHR: ${res.status}`);
  return res.json();
}

export async function getEHRDocuments(
  ehrId: string
): Promise<DocumentData[]> {
  const res = await fetch(`${API_BASE}/api/ehrs/${ehrId}/documents/`);
  if (!res.ok) throw new Error(`Failed to fetch documents: ${res.status}`);
  return res.json();
}

export async function updateDocument(
  ehrId: string,
  docId: string,
  content: string
): Promise<DocumentData> {
  const res = await fetch(
    `${API_BASE}/api/ehrs/${ehrId}/documents/${docId}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    }
  );
  if (!res.ok) throw new Error(`Failed to update document: ${res.status}`);
  return res.json();
}

export function getGenerateDocumentUrl(ehrId: string): string {
  return `${API_BASE}/api/ehrs/${ehrId}/generate/`;
}
