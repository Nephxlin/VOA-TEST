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
