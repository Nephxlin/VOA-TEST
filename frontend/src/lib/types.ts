export interface TranscriptionMessage {
  type: "transcription";
  text: string;
  chunk_text: string;
  chunk_order: number;
  timestamp: string;
  is_final: boolean;
}

export interface SessionSummary {
  session_id: string;
  status: string;
  started_at: string;
  chunk_count: number;
}

export interface ChunkDetail {
  chunk_order: number;
  transcribed_text: string;
  received_at: string;
  duration_ms: number | null;
}

export interface SessionDetail extends SessionSummary {
  full_transcription: string;
  duration_seconds: number | null;
  completed_at: string | null;
  chunks: ChunkDetail[];
}

// --- EHR Types ---

export interface EHRSummary {
  id: string;
  patient_name: string;
  consultation_type: "presencial" | "telemedicina";
  created_at: string;
  updated_at: string;
}

export interface DocumentData {
  id: string;
  ehr_id: string;
  template_identifier: string;
  content: string;
  created_at: string;
}

export interface EHRDetail extends EHRSummary {
  transcription: string;
  extra: Record<string, unknown> | null;
  session_id: string | null;
  documents: DocumentData[];
}

export interface PaginatedEHRs {
  items: EHRSummary[];
  total: number;
  offset: number;
  limit: number;
}

export interface EHRCreatePayload {
  patient_name: string;
  consultation_type: "presencial" | "telemedicina";
  transcription: string;
  extra?: Record<string, unknown> | null;
  session_id?: string | null;
}
