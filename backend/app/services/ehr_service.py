import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Document, EHR, TranscriptionSession
from app.schemas import EHRCreate


async def create_ehr(db: AsyncSession, data: EHRCreate) -> EHR:
    transcription = data.transcription

    # If session_id provided and no transcription, copy from session
    if data.session_id and not transcription:
        result = await db.execute(
            select(TranscriptionSession).where(
                TranscriptionSession.id == data.session_id
            )
        )
        session = result.scalar_one_or_none()
        if session and session.accumulated_text:
            transcription = session.accumulated_text

    ehr = EHR(
        id=str(uuid.uuid4()),
        patient_name=data.patient_name,
        consultation_type=data.consultation_type,
        transcription=transcription,
        extra=data.extra,
        session_id=data.session_id,
    )
    db.add(ehr)
    await db.commit()
    await db.refresh(ehr)
    return ehr


async def list_ehrs(
    db: AsyncSession, offset: int = 0, limit: int = 20
) -> tuple[list[EHR], int]:
    # Count total
    count_result = await db.execute(select(func.count(EHR.id)))
    total = count_result.scalar_one()

    # Fetch page
    result = await db.execute(
        select(EHR).order_by(EHR.created_at.desc()).offset(offset).limit(limit)
    )
    items = list(result.scalars().all())
    return items, total


async def get_ehr_with_documents(db: AsyncSession, ehr_id: str) -> EHR | None:
    result = await db.execute(
        select(EHR).where(EHR.id == ehr_id).options(selectinload(EHR.documents))
    )
    return result.scalar_one_or_none()


async def create_document(
    db: AsyncSession, ehr_id: str, template_identifier: str, content: str
) -> Document:
    doc = Document(
        id=str(uuid.uuid4()),
        ehr_id=ehr_id,
        template_identifier=template_identifier,
        content=content,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return doc


async def get_documents_for_ehr(db: AsyncSession, ehr_id: str) -> list[Document]:
    result = await db.execute(
        select(Document)
        .where(Document.ehr_id == ehr_id)
        .order_by(Document.created_at.desc())
    )
    return list(result.scalars().all())


async def update_document_content(
    db: AsyncSession, doc_id: str, content: str
) -> Document | None:
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if doc is None:
        return None
    doc.content = content
    await db.commit()
    await db.refresh(doc)
    return doc
