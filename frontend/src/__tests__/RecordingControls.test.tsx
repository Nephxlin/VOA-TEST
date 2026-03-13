import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { RecordingControls } from "@/components/RecordingControls";

describe("RecordingControls", () => {
  it("shows start button when not recording", () => {
    render(
      <RecordingControls
        isRecording={false}
        wsStatus="idle"
        onStart={jest.fn()}
        onStop={jest.fn()}
      />
    );
    expect(screen.getByText("Iniciar Gravação")).toBeInTheDocument();
  });

  it("shows stop button when recording", () => {
    render(
      <RecordingControls
        isRecording={true}
        wsStatus="connected"
        onStart={jest.fn()}
        onStop={jest.fn()}
      />
    );
    expect(screen.getByText("Parar Gravação")).toBeInTheDocument();
  });

  it("shows connected status", () => {
    render(
      <RecordingControls
        isRecording={true}
        wsStatus="connected"
        onStart={jest.fn()}
        onStop={jest.fn()}
      />
    );
    expect(screen.getByText("Conectado")).toBeInTheDocument();
  });

  it("calls onStart when start button is clicked", () => {
    const onStart = jest.fn();
    render(
      <RecordingControls
        isRecording={false}
        wsStatus="idle"
        onStart={onStart}
        onStop={jest.fn()}
      />
    );
    fireEvent.click(screen.getByText("Iniciar Gravação"));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("calls onStop when stop button is clicked", () => {
    const onStop = jest.fn();
    render(
      <RecordingControls
        isRecording={true}
        wsStatus="connected"
        onStart={jest.fn()}
        onStop={onStop}
      />
    );
    fireEvent.click(screen.getByText("Parar Gravação"));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
