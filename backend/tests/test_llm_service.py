import pytest

from app.services.llm_service import MockLLMProvider
from app.services.prompt_templates import build_prompt


@pytest.mark.asyncio
async def test_mock_provider_generate():
    provider = MockLLMProvider()
    result = await provider.generate("soap_note template test")
    assert len(result) > 0
    assert "Subjetivo" in result


@pytest.mark.asyncio
async def test_mock_provider_generate_stream():
    provider = MockLLMProvider()
    chunks = []
    async for chunk in provider.generate_stream("soap_note template test"):
        chunks.append(chunk)
    assert len(chunks) > 0
    full_text = "".join(chunks)
    assert "Subjetivo" in full_text


@pytest.mark.asyncio
async def test_mock_provider_prescription():
    provider = MockLLMProvider()
    result = await provider.generate("prescription template test")
    assert "Prescrição" in result or "Medicamentos" in result


@pytest.mark.asyncio
async def test_mock_provider_referral():
    provider = MockLLMProvider()
    result = await provider.generate("referral template test")
    assert "Encaminhamento" in result


def test_build_prompt_soap():
    prompt = build_prompt("soap_note", "Paciente com dor de cabeça.")
    assert "Paciente com dor de cabeça." in prompt
    assert "SOAP" in prompt


def test_build_prompt_prescription():
    prompt = build_prompt("prescription", "Consulta de rotina.")
    assert "Consulta de rotina." in prompt
    assert "Prescrição" in prompt


def test_build_prompt_referral():
    prompt = build_prompt("referral", "Encaminhamento necessário.")
    assert "Encaminhamento necessário." in prompt


def test_build_prompt_unknown_template():
    with pytest.raises(ValueError, match="Unknown template"):
        build_prompt("unknown_template", "test")
