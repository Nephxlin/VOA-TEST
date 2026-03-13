import asyncio
from abc import ABC, abstractmethod
from typing import AsyncIterator

from app.config import settings


class LLMProvider(ABC):
    @abstractmethod
    async def generate(self, prompt: str) -> str: ...

    @abstractmethod
    async def generate_stream(self, prompt: str) -> AsyncIterator[str]: ...


class MockLLMProvider(LLMProvider):
    MOCK_RESPONSES = {
        "soap_note": """## Subjetivo (S)
- Paciente relata dor de cabeça persistente há 3 dias
- Dor localizada na região frontal, de intensidade moderada
- Piora ao final do dia e com esforço visual
- Nega febre, náuseas ou vômitos
- Relata estresse no trabalho recentemente

## Objetivo (O)
- Paciente em bom estado geral, consciente e orientado
- PA: 130/85 mmHg | FC: 78 bpm | Temp: 36.5°C
- Exame neurológico sem alterações focais
- Fundoscopia normal
- Tensão muscular cervical palpável

## Avaliação (A)
- Cefaleia tensional episódica (CID: G44.2)
- Diagnóstico diferencial: enxaqueca sem aura, cefaleia cervicogênica
- Hipertensão arterial limítrofe a investigar

## Plano (P)
- Prescrição de analgésico para alívio sintomático
- Orientação sobre higiene do sono e manejo do estresse
- Solicitar exames: hemograma completo, glicemia, perfil lipídico
- Monitorar pressão arterial (MAPA se necessário)
- Retorno em 15 dias para reavaliação""",
        "prescription": """## Prescrição Médica

**Data:** Consulta atual

### Medicamentos:
1. **Paracetamol 750mg** - Via oral
   - Posologia: 1 comprimido a cada 6 horas, se dor
   - Duração: 5 dias
   - Observações: Não exceder 4 comprimidos ao dia

2. **Ibuprofeno 400mg** - Via oral
   - Posologia: 1 comprimido a cada 8 horas, após as refeições
   - Duração: 3 dias
   - Observações: Tomar com alimento para proteção gástrica

3. **Ciclobenzaprina 5mg** - Via oral
   - Posologia: 1 comprimido à noite, ao deitar
   - Duração: 7 dias
   - Observações: Pode causar sonolência

### Orientações Gerais:
- Manter boa hidratação (mínimo 2L de água/dia)
- Evitar automedicação
- Repouso relativo nos primeiros dias
- Aplicar compressas mornas na região cervical

### Retorno:
- Retorno em 15 dias ou antes se piora dos sintomas""",
        "referral": """## Encaminhamento Médico

**Para:** Neurologia
**Prioridade:** Eletiva

### Motivo do Encaminhamento:
Paciente com quadro de cefaleia recorrente para avaliação especializada e definição diagnóstica.

### Resumo Clínico:
- Cefaleia tensional episódica há aproximadamente 3 meses
- Frequência: 2-3 episódios por semana
- Tratamento com analgésicos comuns com resposta parcial
- Exame neurológico sem déficits focais
- Exames laboratoriais dentro da normalidade

### Hipótese Diagnóstica:
- Cefaleia tensional episódica (G44.2)
- A investigar: enxaqueca sem aura

### Solicitação:
- Avaliação neurológica completa
- Considerar exames de imagem se indicado
- Definição de tratamento profilático se necessário""",
    }

    async def generate(self, prompt: str) -> str:
        await asyncio.sleep(0.1)
        for key, response in self.MOCK_RESPONSES.items():
            if key in prompt or key.replace("_", " ") in prompt:
                return response
        return self.MOCK_RESPONSES["soap_note"]

    async def generate_stream(self, prompt: str) -> AsyncIterator[str]:
        full_text = await self.generate(prompt)
        words = full_text.split(" ")
        for word in words:
            yield word + " "
            await asyncio.sleep(0.03)


class AnthropicLLMProvider(LLMProvider):
    def __init__(self):
        import anthropic

        self.client = anthropic.AsyncAnthropic(api_key=settings.LLM_API_KEY)

    async def generate(self, prompt: str) -> str:
        response = await self.client.messages.create(
            model=settings.LLM_MODEL,
            max_tokens=settings.LLM_MAX_TOKENS,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.content[0].text

    async def generate_stream(self, prompt: str) -> AsyncIterator[str]:
        async with self.client.messages.stream(
            model=settings.LLM_MODEL,
            max_tokens=settings.LLM_MAX_TOKENS,
            messages=[{"role": "user", "content": prompt}],
        ) as stream:
            async for text in stream.text_stream:
                yield text


_provider: LLMProvider | None = None


def get_llm_provider() -> LLMProvider:
    global _provider
    if _provider is None:
        if settings.LLM_PROVIDER == "anthropic":
            _provider = AnthropicLLMProvider()
        else:
            _provider = MockLLMProvider()
    return _provider
