import pytest


@pytest.mark.asyncio
async def test_list_ehrs_empty(client):
    res = await client.get("/api/ehrs/")
    assert res.status_code == 200
    data = res.json()
    assert data["items"] == []
    assert data["total"] == 0


@pytest.mark.asyncio
async def test_create_ehr(client):
    res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "João Silva",
            "consultation_type": "presencial",
            "transcription": "Paciente relata dor de cabeça.",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["patient_name"] == "João Silva"
    assert data["consultation_type"] == "presencial"
    assert data["transcription"] == "Paciente relata dor de cabeça."
    assert data["documents"] == []
    assert "id" in data


@pytest.mark.asyncio
async def test_create_ehr_invalid_consultation_type(client):
    res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Test",
            "consultation_type": "invalid",
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_get_ehr_detail(client):
    # Create first
    create_res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Maria Santos",
            "consultation_type": "telemedicina",
            "transcription": "Consulta de rotina.",
            "extra": {"alergias": ["dipirona"]},
        },
    )
    ehr_id = create_res.json()["id"]

    # Get detail
    res = await client.get(f"/api/ehrs/{ehr_id}/")
    assert res.status_code == 200
    data = res.json()
    assert data["patient_name"] == "Maria Santos"
    assert data["extra"] == {"alergias": ["dipirona"]}


@pytest.mark.asyncio
async def test_get_ehr_not_found(client):
    res = await client.get("/api/ehrs/nonexistent/")
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_list_ehrs_with_pagination(client):
    # Create 3 EHRs
    for i in range(3):
        await client.post(
            "/api/ehrs/",
            json={
                "patient_name": f"Paciente {i}",
                "consultation_type": "presencial",
            },
        )

    # Get page 1 (limit 2)
    res = await client.get("/api/ehrs/?offset=0&limit=2")
    data = res.json()
    assert len(data["items"]) == 2
    assert data["total"] == 3

    # Get page 2
    res = await client.get("/api/ehrs/?offset=2&limit=2")
    data = res.json()
    assert len(data["items"]) == 1


@pytest.mark.asyncio
async def test_generate_document_mock(client):
    # Create EHR with transcription
    create_res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Test Patient",
            "consultation_type": "presencial",
            "transcription": "Paciente relata dor de cabeça há 3 dias.",
        },
    )
    ehr_id = create_res.json()["id"]

    # Generate document via SSE
    res = await client.post(
        f"/api/ehrs/{ehr_id}/generate/",
        json={"template_identifier": "soap_note"},
    )
    assert res.status_code == 200
    assert "text/event-stream" in res.headers["content-type"]

    # Parse SSE response
    body = res.text
    assert "event: chunk" in body
    assert "event: done" in body


@pytest.mark.asyncio
async def test_generate_document_no_transcription(client):
    create_res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Empty",
            "consultation_type": "presencial",
            "transcription": "",
        },
    )
    ehr_id = create_res.json()["id"]

    res = await client.post(
        f"/api/ehrs/{ehr_id}/generate/",
        json={"template_identifier": "soap_note"},
    )
    assert res.status_code == 400


@pytest.mark.asyncio
async def test_list_documents(client):
    # Create EHR + generate document
    create_res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Test",
            "consultation_type": "presencial",
            "transcription": "Consulta de teste.",
        },
    )
    ehr_id = create_res.json()["id"]

    # Generate a document first
    await client.post(
        f"/api/ehrs/{ehr_id}/generate/",
        json={"template_identifier": "soap_note"},
    )

    # List documents
    res = await client.get(f"/api/ehrs/{ehr_id}/documents/")
    assert res.status_code == 200
    docs = res.json()
    assert len(docs) >= 1
    assert docs[0]["template_identifier"] == "soap_note"


@pytest.mark.asyncio
async def test_update_document(client):
    # Create EHR + generate document
    create_res = await client.post(
        "/api/ehrs/",
        json={
            "patient_name": "Test",
            "consultation_type": "presencial",
            "transcription": "Consulta de teste.",
        },
    )
    ehr_id = create_res.json()["id"]

    # Generate a document
    await client.post(
        f"/api/ehrs/{ehr_id}/generate/",
        json={"template_identifier": "prescription"},
    )

    # Get document ID
    docs_res = await client.get(f"/api/ehrs/{ehr_id}/documents/")
    doc_id = docs_res.json()[0]["id"]

    # Update document content
    res = await client.patch(
        f"/api/ehrs/{ehr_id}/documents/{doc_id}/",
        json={"content": "Updated content here."},
    )
    assert res.status_code == 200
    assert res.json()["content"] == "Updated content here."
