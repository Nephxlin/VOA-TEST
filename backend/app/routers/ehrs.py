import json
import logging

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas import (
    DocumentResponse,
    DocumentUpdateRequest,
    EHRCreate,
    EHRDetailResponse,
    EHRListItem,
    GenerateDocumentRequest,
    PaginatedEHRResponse,
)
from app.services import ehr_service
from app.services.llm_service import get_llm_provider
from app.services.prompt_templates import build_prompt

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/ehrs", tags=["ehrs"])


@router.get("/", response_model=PaginatedEHRResponse)
async def list_ehrs(
    offset: int = 0, limit: int = 20, db: AsyncSession = Depends(get_db)
):
    items, total = await ehr_service.list_ehrs(db, offset, limit)
    return PaginatedEHRResponse(
        items=[
            EHRListItem(
                id=e.id,
                patient_name=e.patient_name,
                consultation_type=e.consultation_type,
                created_at=e.created_at,
                updated_at=e.updated_at,
            )
            for e in items
        ],
        total=total,
        offset=offset,
        limit=limit,
    )


@router.post("/", response_model=EHRDetailResponse, status_code=201)
async def create_ehr(data: EHRCreate, db: AsyncSession = Depends(get_db)):
    ehr = await ehr_service.create_ehr(db, data)
    return _ehr_to_detail(ehr, documents_loaded=False)


@router.get("/{ehr_id}/", response_model=EHRDetailResponse)
async def get_ehr(ehr_id: str, db: AsyncSession = Depends(get_db)):
    ehr = await ehr_service.get_ehr_with_documents(db, ehr_id)
    if ehr is None:
        raise HTTPException(status_code=404, detail="EHR not found")
    return _ehr_to_detail(ehr)


@router.post("/{ehr_id}/generate/")
async def generate_document(
    ehr_id: str,
    data: GenerateDocumentRequest,
    db: AsyncSession = Depends(get_db),
):
    ehr = await ehr_service.get_ehr_with_documents(db, ehr_id)
    if ehr is None:
        raise HTTPException(status_code=404, detail="EHR not found")

    if not ehr.transcription:
        raise HTTPException(status_code=400, detail="EHR has no transcription")

    prompt = build_prompt(data.template_identifier, ehr.transcription)
    provider = get_llm_provider()

    async def event_stream():
        accumulated = ""
        try:
            async for chunk in provider.generate_stream(prompt):
                accumulated += chunk
                yield f"event: chunk\ndata: {json.dumps(chunk)}\n\n"

            # Save document to DB
            doc = await ehr_service.create_document(
                db, ehr_id, data.template_identifier, accumulated
            )
            doc_response = DocumentResponse(
                id=doc.id,
                ehr_id=doc.ehr_id,
                template_identifier=doc.template_identifier,
                content=doc.content,
                created_at=doc.created_at,
            )
            yield f"event: done\ndata: {doc_response.model_dump_json()}\n\n"
        except Exception as e:
            logger.error(f"LLM generation error: {e}")
            yield f"event: error\ndata: {json.dumps(str(e))}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{ehr_id}/documents/", response_model=list[DocumentResponse])
async def list_documents(ehr_id: str, db: AsyncSession = Depends(get_db)):
    docs = await ehr_service.get_documents_for_ehr(db, ehr_id)
    return [
        DocumentResponse(
            id=d.id,
            ehr_id=d.ehr_id,
            template_identifier=d.template_identifier,
            content=d.content,
            created_at=d.created_at,
        )
        for d in docs
    ]


@router.patch("/{ehr_id}/documents/{doc_id}/", response_model=DocumentResponse)
async def update_document(
    ehr_id: str,
    doc_id: str,
    data: DocumentUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    doc = await ehr_service.update_document_content(db, doc_id, data.content)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentResponse(
        id=doc.id,
        ehr_id=doc.ehr_id,
        template_identifier=doc.template_identifier,
        content=doc.content,
        created_at=doc.created_at,
    )


def _ehr_to_detail(ehr, documents_loaded: bool = True) -> EHRDetailResponse:
    documents = []
    if documents_loaded and hasattr(ehr, "documents") and ehr.documents:
        documents = [
            DocumentResponse(
                id=d.id,
                ehr_id=d.ehr_id,
                template_identifier=d.template_identifier,
                content=d.content,
                created_at=d.created_at,
            )
            for d in ehr.documents
        ]
    return EHRDetailResponse(
        id=ehr.id,
        patient_name=ehr.patient_name,
        consultation_type=ehr.consultation_type,
        transcription=ehr.transcription,
        extra=ehr.extra,
        session_id=ehr.session_id,
        created_at=ehr.created_at,
        updated_at=ehr.updated_at,
        documents=documents,
    )
