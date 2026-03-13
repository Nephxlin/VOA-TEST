"""Tests for the WhisperTranscriber module.

NOTE: These tests verify the transcriber class structure and error handling.
Full integration tests with the Whisper model require ffmpeg and the model download,
so they are best run in the Docker environment.
"""

from unittest.mock import MagicMock, patch

import pytest

from app.transcription import WhisperTranscriber


def test_transcriber_init():
    t = WhisperTranscriber(
        model_size="base",
        device="cpu",
        compute_type="int8",
        language="pt",
    )
    assert t.model_size == "base"
    assert t.language == "pt"
    assert t._model is None


def test_transcribe_without_model_raises():
    t = WhisperTranscriber(
        model_size="base",
        device="cpu",
        compute_type="int8",
        language="pt",
    )
    with pytest.raises(RuntimeError, match="not loaded"):
        t._transcribe_sync(b"fake audio data")


@patch("faster_whisper.WhisperModel")
def test_load_model(mock_whisper_model):
    mock_instance = MagicMock()
    mock_whisper_model.return_value = mock_instance

    t = WhisperTranscriber(
        model_size="base",
        device="cpu",
        compute_type="int8",
        language="pt",
    )
    t.load_model()

    mock_whisper_model.assert_called_once_with("base", device="cpu", compute_type="int8")
    assert t._model is mock_instance
