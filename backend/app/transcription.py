import asyncio
import logging
import subprocess
import tempfile
from pathlib import Path

logger = logging.getLogger(__name__)


class WhisperTranscriber:
    def __init__(self, model_size: str, device: str, compute_type: str, language: str):
        self.model_size = model_size
        self.device = device
        self.compute_type = compute_type
        self.language = language
        self._model = None

    def load_model(self):
        from faster_whisper import WhisperModel

        logger.info(
            "Loading Whisper model: size=%s, device=%s, compute_type=%s",
            self.model_size,
            self.device,
            self.compute_type,
        )
        self._model = WhisperModel(
            self.model_size,
            device=self.device,
            compute_type=self.compute_type,
        )
        logger.info("Whisper model loaded successfully")

    def _convert_to_wav(self, audio_bytes: bytes) -> str | None:
        """Convert audio bytes to WAV using ffmpeg directly. Returns temp WAV path or None."""
        webm_path = None
        wav_path = None
        try:
            # Write input to temp file with .webm extension so ffmpeg knows the format
            with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
                tmp.write(audio_bytes)
                webm_path = tmp.name

            wav_path = webm_path.replace(".webm", ".wav")

            result = subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", webm_path,
                    "-ar", "16000",      # 16kHz sample rate for Whisper
                    "-ac", "1",          # mono
                    "-f", "wav",
                    wav_path,
                ],
                capture_output=True,
                timeout=30,
            )

            if result.returncode != 0:
                stderr = result.stderr.decode(errors="replace")
                logger.warning("ffmpeg conversion failed: %s", stderr[-200:])
                Path(wav_path).unlink(missing_ok=True)
                return None

            return wav_path

        except Exception as e:
            logger.error("Audio conversion error: %s", e)
            if wav_path:
                Path(wav_path).unlink(missing_ok=True)
            return None
        finally:
            if webm_path:
                Path(webm_path).unlink(missing_ok=True)

    def _transcribe_sync(self, audio_bytes: bytes) -> str:
        if self._model is None:
            raise RuntimeError("Whisper model not loaded. Call load_model() first.")

        if len(audio_bytes) < 100:
            return ""

        wav_path = self._convert_to_wav(audio_bytes)
        if wav_path is None:
            return "[audio chunk could not be decoded]"

        try:
            segments, _info = self._model.transcribe(
                wav_path,
                language=self.language,
                beam_size=5,
                vad_filter=True,
            )
            text = " ".join(segment.text.strip() for segment in segments)
            return text
        except Exception as e:
            logger.error("Transcription error: %s", e)
            return f"[transcription error: {e}]"
        finally:
            Path(wav_path).unlink(missing_ok=True)

    async def transcribe_chunk(self, audio_bytes: bytes) -> str:
        return await asyncio.to_thread(self._transcribe_sync, audio_bytes)
