TEMPLATES = {
    "soap_note": """Você é um assistente médico especializado em documentação clínica.
Com base na transcrição da consulta médica abaixo, gere uma nota SOAP completa e estruturada em português brasileiro.

A nota deve seguir este formato:

## Subjetivo (S)
- Queixa principal do paciente
- História da doença atual
- Sintomas relatados

## Objetivo (O)
- Achados do exame físico mencionados
- Sinais vitais (se mencionados)
- Observações clínicas

## Avaliação (A)
- Hipóteses diagnósticas
- Diagnóstico diferencial
- Impressão clínica

## Plano (P)
- Conduta terapêutica
- Exames solicitados
- Orientações ao paciente
- Retorno/acompanhamento

TRANSCRIÇÃO DA CONSULTA:
{transcription}

Gere a nota SOAP agora:""",
    "prescription": """Você é um assistente médico especializado em prescrições médicas.
Com base na transcrição da consulta médica abaixo, gere uma prescrição médica estruturada em português brasileiro.

A prescrição deve seguir este formato:

## Prescrição Médica

**Paciente:** [extrair da transcrição]
**Data:** [data atual]

### Medicamentos:
1. [Nome do medicamento] - [dosagem] - [via de administração]
   - Posologia: [frequência e duração]
   - Observações: [se houver]

### Orientações Gerais:
- [orientações relevantes]

### Retorno:
- [prazo para retorno]

TRANSCRIÇÃO DA CONSULTA:
{transcription}

Gere a prescrição agora:""",
    "referral": """Você é um assistente médico especializado em encaminhamentos médicos.
Com base na transcrição da consulta médica abaixo, gere um encaminhamento médico estruturado em português brasileiro.

O encaminhamento deve seguir este formato:

## Encaminhamento Médico

**De:** [médico solicitante]
**Para:** [especialidade de destino]
**Paciente:** [extrair da transcrição]

### Motivo do Encaminhamento:
[descrição clara do motivo]

### Resumo Clínico:
- Queixa principal
- História relevante
- Exames realizados
- Tratamentos já tentados

### Hipótese Diagnóstica:
[diagnóstico ou suspeita]

### Solicitação:
[o que se espera do especialista]

TRANSCRIÇÃO DA CONSULTA:
{transcription}

Gere o encaminhamento agora:""",
}


def build_prompt(template_identifier: str, transcription: str) -> str:
    template = TEMPLATES.get(template_identifier)
    if not template:
        raise ValueError(f"Unknown template: {template_identifier}")
    return template.format(transcription=transcription)
