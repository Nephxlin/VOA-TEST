import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { TranscriptionArea } from "@/components/TranscriptionArea";
import { TranscriptionMessage } from "@/lib/types";

describe("TranscriptionArea", () => {
  it("shows placeholder when no transcriptions", () => {
    render(<TranscriptionArea transcriptions={[]} />);
    expect(
      screen.getByText("A transcrição aparecerá aqui em tempo real...")
    ).toBeInTheDocument();
  });

  it("renders transcription timeline entries", () => {
    const messages: TranscriptionMessage[] = [
      {
        type: "transcription",
        text: "Hello world",
        chunk_text: "Hello world",
        chunk_order: 1,
        timestamp: "2026-01-01T00:00:00Z",
        is_final: false,
      },
    ];
    render(<TranscriptionArea transcriptions={messages} />);
    expect(screen.getByText("Hello world")).toBeInTheDocument();
    expect(screen.getByText("Gravando")).toBeInTheDocument();
    expect(screen.getByText("1 segmento")).toBeInTheDocument();
  });

  it("renders final transcription with complete header", () => {
    const messages: TranscriptionMessage[] = [
      {
        type: "transcription",
        text: "First chunk",
        chunk_text: "First chunk",
        chunk_order: 1,
        timestamp: "2026-01-01T00:00:00Z",
        is_final: false,
      },
      {
        type: "transcription",
        text: "First chunk Second chunk",
        chunk_text: "Second chunk",
        chunk_order: 2,
        timestamp: "2026-01-01T00:00:02Z",
        is_final: false,
      },
      {
        type: "transcription",
        text: "First chunk Second chunk",
        chunk_text: "",
        chunk_order: 2,
        timestamp: "2026-01-01T00:00:04Z",
        is_final: true,
      },
    ];
    render(<TranscriptionArea transcriptions={messages} />);
    expect(screen.getByText("Transcrição Completa")).toBeInTheDocument();
    expect(screen.getByText("First chunk")).toBeInTheDocument();
    expect(screen.getByText("Second chunk")).toBeInTheDocument();
    expect(screen.getByText("2 segmentos")).toBeInTheDocument();
  });

  it("shows elapsed time on timeline entries", () => {
    const messages: TranscriptionMessage[] = [
      {
        type: "transcription",
        text: "A",
        chunk_text: "A",
        chunk_order: 1,
        timestamp: "2026-01-01T00:00:00Z",
        is_final: false,
      },
      {
        type: "transcription",
        text: "A B",
        chunk_text: "B",
        chunk_order: 2,
        timestamp: "2026-01-01T00:00:30Z",
        is_final: false,
      },
    ];
    render(<TranscriptionArea transcriptions={messages} />);
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(screen.getByText("00:30")).toBeInTheDocument();
  });
});
