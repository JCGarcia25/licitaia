import io

from docx import Document as WordDocument
from openpyxl import Workbook
from pypdf import PdfWriter
from reportlab.pdfgen import canvas

from app.db.models import Opportunity, Subscription, User
from app.services.demo import seed_demo_if_empty

OBJ = "Implementación y soporte de una plataforma de gestión documental para Archivo Municipal Ficticio"
BASE = [
    "QA-2026-PL-001",
    f"Objeto del proceso: {OBJ}",
    "Entidad contratante: Archivo Municipal Ficticio",
    "Modalidad de selección: Licitación Pública",
    "Presupuesto oficial: $ 245.800.000",
    "Fecha de cierre: 22/12/2026 16:30",
    "Criterios de evaluación: Precio 40 puntos, experiencia 35 puntos y soporte 25 puntos.",
]
REQ = [
    "El proponente deberá acreditar dos contratos similares de gestión documental, requisito habilitante.",
    "Se exige póliza de cumplimiento del 10% del valor del contrato durante 12 meses.",
    "El oferente debe demostrar capacidad financiera mediante estados financieros certificados.",
    "El equipo deberá incluir un profesional certificado en ISO 9001.",
    "No se exige experiencia internacional para presentar la oferta.",
]
MIME = {"pdf":"application/pdf","docx":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","xlsx":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}


def pdf(pages):
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    for lines in pages:
        block = c.beginText(40, 800)
        for line in lines:
            block.textLine(line)
        c.drawText(block)
        c.showPage()
    c.save()
    return buf.getvalue()


def docx(lines, in_table=False):
    doc = WordDocument()
    if in_table:
        doc.add_paragraph("QA-2026-PL-001")
        table = doc.add_table(rows=0, cols=1)
        for line in lines:
            table.add_row().cells[0].text = line
    else:
        for line in lines:
            doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def xlsx(lines):
    wb = Workbook()
    wb.active.title = "Resumen"
    for line in lines[:len(BASE)]:
        wb.active.append([line])
    sheet = wb.create_sheet("Requisitos")
    for line in lines[len(BASE):]:
        sheet.append([line])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def scan():
    pdf = PdfWriter()
    pdf.add_blank_page(width=600, height=800)
    buf = io.BytesIO()
    pdf.write(buf)
    return buf.getvalue()



def test_analisis_con_citas_y_adendas(client, db):
    seed_demo_if_empty(db)
    email = "pliegos-qa@licitaia.co"
    registration = client.post("/api/auth/register", json={
        "email": email, "password": "PruebaSintetica123", "full_name": "QA sintética",
    })
    assert registration.status_code == 201, registration.text
    headers = {"Authorization": "Bearer " + registration.json()["access_token"]}
    user = db.query(User).filter_by(email=email).one()
    db.add(Subscription(user_id=user.id, plan="profesional", status="activa", provider="test"))
    opp = Opportunity(source="secop2", source_id="QA-2026-PL-001", objeto=OBJ,
                      entidad="Archivo Municipal Ficticio", estado="En proceso",
                      raw_json={"referencia_del_proceso": "QA-REFERENCIA-2026"})
    db.add(opp)
    db.commit()
    base = f"/api/opportunities/{opp.id}"

    def upload(filename, content):
        ext = filename.rsplit(".", 1)[1]
        response = client.post("/api/documents", files={"file": (filename, content, MIME[ext])},
                               data={"opportunity_id": str(opp.id)}, headers=headers)
        assert response.status_code == 200, response.text
        return response.json()["id"]

    upload("adenda.pdf", pdf([[
        "Adenda 1 QA-REFERENCIA-2026.", "Fecha de cierre: 29/12/2026 16:30",
        "Presupuesto oficial: $ 260.000.000",
    ]]))
    for filename, content, ref in [
        ("pliego.pdf", pdf([BASE, REQ]), "p. 1"),
        ("pliego.docx", docx(BASE[:6] + ["Criterios de evaluación", "Precio 40 puntos.", "Experiencia 35 puntos y soporte 25 puntos."] + REQ), "sección 5"),
        ("pliego.xlsx", xlsx(BASE + REQ), "sección 1"),
        ("tabla.docx", docx(BASE + REQ, in_table=True), "tabla 1"),
    ]:
        doc_id = upload(filename, content)
        response = client.post(base + "/analyze", params={"document_id": doc_id}, headers=headers)
        assert response.status_code == 200, response.text
        summary = response.json()["resumen"]
        assert summary["presupuesto_oficial"]["valor"] == "245.800.000"
        assert summary["presupuesto_oficial"]["referencia"] == ref
        assert summary["fecha_hora_cierre"]["valor"] == "22/12/2026 16:30"
        assert "Precio 40 puntos" in summary["criterios_evaluacion"]["valor"]
        assert "soporte 25 puntos" in summary["criterios_evaluacion"]["valor"]
        detalle = client.get(base, headers=headers).json()
        assert any(r["es_excluyente"] and r["evidencia"] and r["referencia"]
                   for r in detalle["analysis"]["requisitos"])

    combined = client.post(base + "/analyze", headers=headers)
    assert combined.status_code == 200, combined.text
    summary = combined.json()["resumen"]
    assert summary["fecha_hora_cierre"]["valor"] == "29/12/2026 16:30"
    assert summary["fecha_hora_cierre"]["documento"] == "adenda.pdf"
    assert summary["presupuesto_oficial"]["valor"] == "260.000.000"
    assert summary["objeto_contractual"]["valor"] == OBJ
    assert any(d["documento"] == "adenda.pdf" and d["pertenece_al_proceso"]
               for d in combined.json()["documentos"])

    upload("adenda-2.pdf", pdf([["Adenda 2 QA-2026-PL-001", "Fecha de cierre: 30/12/2026 16:30"]]))
    upload("adenda-3.pdf", pdf([["Adenda 3 QA-2026-PL-001", "Presupuesto oficial: $ 270.000.000"]]))
    combined = client.post(base + "/analyze", headers=headers)
    assert combined.status_code == 200, combined.text
    assert combined.json()["resumen"]["fecha_hora_cierre"]["documento"] == "adenda-2.pdf"
    assert combined.json()["resumen"]["presupuesto_oficial"]["documento"] == "adenda-3.pdf"

    upload("adenda-sin-numero.pdf", pdf([["Adenda QA-2026-PL-001", "Fecha de cierre: 31/12/2026 16:30"]]))
    combined = client.post(base + "/analyze", headers=headers)
    assert combined.status_code == 200, combined.text
    assert "fecha_hora_cierre" not in combined.json()["resumen"]
    assert combined.json()["resumen"]["advertencias"]

    for filename, content, diagnostic in [
        ("escaneado.pdf", scan(), "OCR"),
        ("ajeno.docx", docx(["Adenda QA-2026-PL-001-OTRO", "Construcción de un puente vehicular."]), "no coincide"),
    ]:
        doc_id = upload(filename, content)
        response = client.post(base + "/analyze", params={"document_id": doc_id}, headers=headers)
        assert response.status_code == 422, response.text
        validation = response.json()["detail"]["documentos"][0]
        assert not validation["pertenece_al_proceso"]
        assert diagnostic in validation["motivo"]
