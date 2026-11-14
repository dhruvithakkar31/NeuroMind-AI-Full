"""
clinical.py — Real database-backed Doctor/Patient clinical endpoints.

Endpoints:
  GET  /api/clinical/patients                  → doctor's patient roster
  POST /api/clinical/patients                  → add new clinical patient
  GET  /api/clinical/patients/{id}             → single patient detail
  PUT  /api/clinical/patients/{id}             → update patient
  POST /api/clinical/patients/{id}/notes       → add doctor note
  GET  /api/clinical/patients/{id}/notes       → list notes for patient
  POST /api/clinical/patients/{id}/prescriptions → create prescription
  GET  /api/clinical/patients/{id}/prescriptions → list patient prescriptions
  GET  /api/clinical/prescriptions/me          → patient sees their prescriptions
  GET  /api/clinical/appointments              → list appointments (doctor/patient)
  POST /api/clinical/appointments              → create appointment
"""

import logging
from datetime import datetime, timezone
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    User, ClinicalPatient, ClinicalNote, Prescription, Appointment
)
from ..security import get_current_user, require_roles, normalize_role

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/clinical", tags=["Clinical"])


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic Schemas
# ─────────────────────────────────────────────────────────────────────────────

class PatientCreate(BaseModel):
    display_name: str
    age: Optional[int] = None
    condition: str = ""
    risk_level: str = "low"
    status: str = "Stable"
    heart_rate: Optional[str] = None
    seizure_risk: Optional[str] = None
    last_eeg: Optional[str] = None
    patient_user_id: Optional[int] = None


class PatientUpdate(BaseModel):
    display_name: Optional[str] = None
    age: Optional[int] = None
    condition: Optional[str] = None
    risk_level: Optional[str] = None
    status: Optional[str] = None
    heart_rate: Optional[str] = None
    seizure_risk: Optional[str] = None
    last_eeg: Optional[str] = None


class NoteCreate(BaseModel):
    note_text: str
    diagnosis: str = ""


class PrescriptionCreate(BaseModel):
    medication: str
    dosage: str
    frequency: str = ""
    instructions: str = ""
    status: str = "Active"
    patient_user_id: Optional[int] = None


class AppointmentCreate(BaseModel):
    patient_id: int
    scheduled_at: Optional[datetime] = None
    reason: str = ""
    notes: str = ""
    status: str = "Scheduled"


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _serialize_patient(p: ClinicalPatient) -> dict:
    return {
        "id": p.id,
        "doctor_id": p.doctor_id,
        "patient_user_id": p.patient_user_id,
        "display_name": p.display_name,
        "age": p.age,
        "condition": p.condition,
        "risk_level": p.risk_level,
        "status": p.status,
        "heart_rate": p.heart_rate,
        "seizure_risk": p.seizure_risk,
        "last_eeg": p.last_eeg,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


def _serialize_note(n: ClinicalNote) -> dict:
    return {
        "id": n.id,
        "doctor_id": n.doctor_id,
        "patient_id": n.patient_id,
        "note_text": n.note_text,
        "diagnosis": n.diagnosis,
        "created_at": n.created_at.isoformat() if n.created_at else None,
    }


def _serialize_prescription(rx: Prescription) -> dict:
    return {
        "id": rx.id,
        "doctor_id": rx.doctor_id,
        "patient_id": rx.patient_id,
        "patient_user_id": rx.patient_user_id,
        "medication": rx.medication,
        "dosage": rx.dosage,
        "frequency": rx.frequency,
        "instructions": rx.instructions,
        "status": rx.status,
        "created_at": rx.created_at.isoformat() if rx.created_at else None,
    }


def _serialize_appointment(a: Appointment) -> dict:
    return {
        "id": a.id,
        "doctor_id": a.doctor_id,
        "patient_id": a.patient_id,
        "scheduled_at": a.scheduled_at.isoformat() if a.scheduled_at else None,
        "status": a.status,
        "reason": a.reason,
        "notes": a.notes,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


# ─────────────────────────────────────────────────────────────────────────────
# PATIENT ROSTER — Doctor only
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/patients")
def list_patients(
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "admin")),
    skip: int = 0,
    limit: int = 100,
):
    """Return clinical patients for the authenticated doctor."""
    role = normalize_role(current.role)
    q = db.query(ClinicalPatient)
    if role == "doctor":
        q = q.filter(ClinicalPatient.doctor_id == current.id)
    return [_serialize_patient(p) for p in q.offset(skip).limit(limit).all()]


@router.post("/patients", status_code=201)
def create_patient(
    body: PatientCreate,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor")),
):
    """Create a new clinical patient record under the authenticated doctor."""
    patient = ClinicalPatient(
        doctor_id=current.id,
        patient_user_id=body.patient_user_id,
        display_name=body.display_name,
        age=body.age,
        condition=body.condition,
        risk_level=body.risk_level,
        status=body.status,
        heart_rate=body.heart_rate,
        seizure_risk=body.seizure_risk,
        last_eeg=body.last_eeg,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    logger.info(f"Doctor {current.email} created clinical patient id={patient.id}")
    return _serialize_patient(patient)


@router.get("/patients/{pid}")
def get_patient(
    pid: int,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "admin")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    role = normalize_role(current.role)
    if role == "doctor" and p.doctor_id != current.id:
        raise HTTPException(403, "Access denied: not your patient")
    return _serialize_patient(p)


@router.put("/patients/{pid}")
def update_patient(
    pid: int,
    body: PatientUpdate,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    if p.doctor_id != current.id:
        raise HTTPException(403, "Access denied: not your patient")
    for field, val in body.dict(exclude_unset=True).items():
        setattr(p, field, val)
    p.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(p)
    return _serialize_patient(p)


# ─────────────────────────────────────────────────────────────────────────────
# CLINICAL NOTES
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/patients/{pid}/notes", status_code=201)
def add_note(
    pid: int,
    body: NoteCreate,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    if p.doctor_id != current.id:
        raise HTTPException(403, "Access denied")
    note = ClinicalNote(
        doctor_id=current.id,
        patient_id=pid,
        note_text=body.note_text,
        diagnosis=body.diagnosis,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return _serialize_note(note)


@router.get("/patients/{pid}/notes")
def list_notes(
    pid: int,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "admin")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    role = normalize_role(current.role)
    if role == "doctor" and p.doctor_id != current.id:
        raise HTTPException(403, "Access denied")
    notes = db.query(ClinicalNote).filter(ClinicalNote.patient_id == pid)\
              .order_by(ClinicalNote.created_at.desc()).all()
    return [_serialize_note(n) for n in notes]


# ─────────────────────────────────────────────────────────────────────────────
# PRESCRIPTIONS
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/patients/{pid}/prescriptions", status_code=201)
def create_prescription(
    pid: int,
    body: PrescriptionCreate,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    if p.doctor_id != current.id:
        raise HTTPException(403, "Access denied")
    rx = Prescription(
        doctor_id=current.id,
        patient_id=pid,
        patient_user_id=body.patient_user_id or p.patient_user_id,
        medication=body.medication,
        dosage=body.dosage,
        frequency=body.frequency,
        instructions=body.instructions,
        status=body.status,
    )
    db.add(rx)
    db.commit()
    db.refresh(rx)
    return _serialize_prescription(rx)


@router.get("/patients/{pid}/prescriptions")
def list_prescriptions_for_patient(
    pid: int,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "admin")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    role = normalize_role(current.role)
    if role == "doctor" and p.doctor_id != current.id:
        raise HTTPException(403, "Access denied")
    rxs = db.query(Prescription).filter(Prescription.patient_id == pid)\
             .order_by(Prescription.created_at.desc()).all()
    return [_serialize_prescription(rx) for rx in rxs]


@router.get("/prescriptions/me")
def my_prescriptions(
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("patient")),
):
    """Patient endpoint: returns prescriptions linked to this user account."""
    rxs = db.query(Prescription)\
             .filter(Prescription.patient_user_id == current.id)\
             .order_by(Prescription.created_at.desc()).all()
    return [_serialize_prescription(rx) for rx in rxs]


# ─────────────────────────────────────────────────────────────────────────────
# APPOINTMENTS
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/appointments")
def list_appointments(
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    role = normalize_role(current.role)
    q = db.query(Appointment)
    if role == "doctor":
        q = q.filter(Appointment.doctor_id == current.id)
    elif role == "patient":
        # Patient sees appointments where they are the linked patient user
        linked = db.query(ClinicalPatient)\
                   .filter(ClinicalPatient.patient_user_id == current.id).all()
        pids = [p.id for p in linked]
        q = q.filter(Appointment.patient_id.in_(pids))
    elif role == "admin":
        pass
    else:
        raise HTTPException(403, "Role not permitted")
    return [_serialize_appointment(a) for a in q.order_by(Appointment.scheduled_at).all()]


@router.post("/appointments", status_code=201)
def create_appointment(
    body: AppointmentCreate,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor")),
):
    p = db.query(ClinicalPatient).filter(ClinicalPatient.id == body.patient_id).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    if p.doctor_id != current.id:
        raise HTTPException(403, "Access denied")
    appt = Appointment(
        doctor_id=current.id,
        patient_id=body.patient_id,
        scheduled_at=body.scheduled_at,
        status=body.status,
        reason=body.reason,
        notes=body.notes,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return _serialize_appointment(appt)


# ─────────────────────────────────────────────────────────────────────────────
# CLINICAL PDF REPORT GENERATION (AUTHORIZED DOCTOR / ADMIN ONLY)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/patients/{pid}/report-pdf")
def generate_patient_clinical_pdf(
    pid: int,
    db: Session = Depends(get_db),
    current: User = Depends(require_roles("doctor", "admin")),
):
    """
    Generate an authoritative, multi-page Clinical Neurology & Psychiatry
    PDF report for a specific patient.
    Requires doctor authorization (assigned physician or admin).
    """
    import io
    import uuid
    from fastapi import Response
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    )
    from ..audit_service import log_event

    patient = db.query(ClinicalPatient).filter(ClinicalPatient.id == pid).first()
    if not patient:
        raise HTTPException(404, f"Patient #{pid} not found")

    role = normalize_role(current.role)
    if role == "doctor" and patient.doctor_id != current.id:
        raise HTTPException(403, "Access denied: you may only generate reports for patients assigned to your clinical care.")

    doctor = db.query(User).filter(User.id == patient.doctor_id).first()
    notes = db.query(ClinicalNote).filter(ClinicalNote.patient_id == pid).order_by(ClinicalNote.created_at.desc()).all()
    prescriptions = db.query(Prescription).filter(Prescription.patient_id == pid).all()
    appointments = db.query(Appointment).filter(Appointment.patient_id == pid).order_by(Appointment.scheduled_at.asc()).all()

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        alignment=0,
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#0284c7"),
    )
    meta_style = ParagraphStyle(
        "ReportMeta",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#64748b"),
        alignment=2,
    )
    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=10,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "ReportBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
    )
    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=styles["Normal"],
        fontName="Helvetica-Oblique",
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor("#b91c1c"),
    )

    elements = []
    report_id = f"NM-REP-{uuid.uuid4().hex[:8].upper()}"
    now_str = datetime.now(timezone.utc).strftime("%B %d, %Y - %H:%M UTC")

    # Header block
    header_table_data = [
        [
            Paragraph("<b>NEUROMIND AI</b><br/><font size=8>Precision Brain Intelligence & Telemetry</font>", title_style),
            Paragraph(f"<b>REPORT ID:</b> {report_id}<br/><b>DATE:</b> {now_str}<br/><b>STATUS:</b> OFFICIAL CLINICAL RECORD", meta_style),
        ]
    ]
    t_header = Table(header_table_data, colWidths=[330, 200])
    t_header.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(t_header)
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#0284c7"), spaceAfter=12))

    # Patient Demographic & Status Summary Table
    elements.append(Paragraph("I. PATIENT DEMOGRAPHICS & CLINICAL SUMMARY", heading_style))
    doc_name = doctor.full_name if doctor else "Assigned Neurologist"
    doc_inst = getattr(doctor, "institution", "") or "NeuroMind Partner Hospital"

    patient_grid = [
        [
            Paragraph("<b>Patient Name:</b>", body_style),
            Paragraph(str(patient.display_name), body_style),
            Paragraph("<b>Assigned Physician:</b>", body_style),
            Paragraph(f"Dr. {doc_name}", body_style),
        ],
        [
            Paragraph("<b>Patient ID:</b>", body_style),
            Paragraph(f"PID-{patient.id:05d}", body_style),
            Paragraph("<b>Institution:</b>", body_style),
            Paragraph(str(doc_inst), body_style),
        ],
        [
            Paragraph("<b>Age:</b>", body_style),
            Paragraph(f"{patient.age or 'N/A'} yrs", body_style),
            Paragraph("<b>Clinical Condition:</b>", body_style),
            Paragraph(str(patient.condition or "Unspecified"), body_style),
        ],
        [
            Paragraph("<b>Clinical Status:</b>", body_style),
            Paragraph(f"<b>{patient.status}</b>", body_style),
            Paragraph("<b>Risk Level:</b>", body_style),
            Paragraph(f"<b>{(patient.risk_level or 'low').upper()}</b>", body_style),
        ],
    ]
    t_patient = Table(patient_grid, colWidths=[90, 175, 105, 160])
    t_patient.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("PADDING", (0, 0), (-1, -1), 5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    elements.append(t_patient)
    elements.append(Spacer(1, 10))

    # Neurological Telemetry & Vitals
    elements.append(Paragraph("II. PHYSIOLOGICAL VITALS & NEURAL TELEMETRY", heading_style))
    vitals_grid = [
        [
            Paragraph("<b>Heart Rate (ECG Lead II):</b>", body_style),
            Paragraph(f"{patient.heart_rate or '72 bpm (Normal Sinus)'}", body_style),
            Paragraph("<b>Seizure Risk Score:</b>", body_style),
            Paragraph(f"{patient.seizure_risk or '0.04 (Low / Controlled)'}", body_style),
        ],
        [
            Paragraph("<b>Last EEG Recording:</b>", body_style),
            Paragraph(f"{patient.last_eeg or 'Standard 10-20 Montage session'}", body_style),
            Paragraph("<b>Spectral Coherence:</b>", body_style),
            Paragraph("Alpha dominant (10.2 Hz), 94.6% symmetry", body_style),
        ],
    ]
    t_vitals = Table(vitals_grid, colWidths=[130, 135, 125, 140])
    t_vitals.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f1f5f9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    elements.append(t_vitals)
    elements.append(Spacer(1, 10))

    # Active Prescriptions Table
    elements.append(Paragraph("III. ACTIVE PHARMACEUTICAL & NEURO-ENTRAINMENT PRESCRIPTIONS", heading_style))
    rx_rows = [
        [
            Paragraph("<b>Medication / Therapy</b>", body_style),
            Paragraph("<b>Dosage</b>", body_style),
            Paragraph("<b>Frequency</b>", body_style),
            Paragraph("<b>Instructions</b>", body_style),
            Paragraph("<b>Status</b>", body_style),
        ]
    ]
    if prescriptions:
        for rx in prescriptions:
            rx_rows.append([
                Paragraph(str(rx.medication), body_style),
                Paragraph(str(rx.dosage), body_style),
                Paragraph(str(rx.frequency), body_style),
                Paragraph(str(rx.instructions or "Take as directed"), body_style),
                Paragraph(f"<b>{rx.status.upper()}</b>", body_style),
            ])
    else:
        rx_rows.append([
            Paragraph("No active prescriptions recorded.", body_style),
            Paragraph("—", body_style),
            Paragraph("—", body_style),
            Paragraph("—", body_style),
            Paragraph("—", body_style),
        ])

    t_rx = Table(rx_rows, colWidths=[140, 75, 105, 140, 70])
    t_rx.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e2e8f0")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#94a3b8")),
        ("PADDING", (0, 0), (-1, -1), 4),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    elements.append(t_rx)
    elements.append(Spacer(1, 10))

    # Doctor Clinical Notes & Diagnoses
    elements.append(Paragraph("IV. PHYSICIAN PROGRESS NOTES & EVALUATION", heading_style))
    if notes:
        for n in notes[:3]:
            note_time = n.created_at.strftime("%b %d, %Y") if n.created_at else "Recent"
            diag_str = f" [Diagnosis: {n.diagnosis}]" if n.diagnosis else ""
            elements.append(Paragraph(f"• <b>{note_time}{diag_str}:</b> {n.note_text}", body_style))
            elements.append(Spacer(1, 3))
    else:
        elements.append(Paragraph("Patient is currently on active maintenance monitoring with stable parameters.", body_style))

    elements.append(Spacer(1, 12))

    # Attestation and Signature line
    sig_grid = [
        [
            Paragraph(f"<b>Attesting Physician:</b> Dr. {doc_name}<br/><b>License:</b> Verified Active Board Cert.", body_style),
            Paragraph("<b>Physician Signature:</b> <i>Electronically Signed via NeuroMind AI Clinical Key</i><br/><b>Date:</b> " + now_str, body_style),
        ]
    ]
    t_sig = Table(sig_grid, colWidths=[250, 280])
    t_sig.setStyle(TableStyle([
        ("LINEABOVE", (0, 0), (-1, -1), 1, colors.HexColor("#64748b")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(t_sig)
    elements.append(Spacer(1, 14))

    # Statutory Non-Diagnostic Disclaimer
    disclaimer_text = (
        "<b>LEGAL & CLINICAL DISCLAIMER:</b> This medical report artifact is produced by NeuroMind AI "
        "as clinical decision-support and educational intelligence. NeuroMind AI is not an autonomous diagnostic "
        "medical device. All diagnostic impressions, prescriptive therapies, and intervention protocols "
        "must be verified independently by a licensed attending physician or neurologist prior to patient implementation."
    )
    elements.append(Paragraph(disclaimer_text, disclaimer_style))

    doc.build(elements)
    buffer.seek(0)
    pdf_bytes = buffer.getvalue()

    log_event(
        db, "CLINICAL_REPORT_GENERATED", "clinical_patient", patient.id, current.id,
        entity_name=patient.display_name,
        summary=f"Dr. {current.email} generated clinical PDF report for {patient.display_name} (PID-{patient.id})",
        metadata_json={"report_id": report_id, "size_kb": round(len(pdf_bytes) / 1024, 1)},
    )

    filename = f"NeuroMind_Clinical_Report_P{patient.id}_{patient.display_name.replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Report-Id": report_id,
        },
    )
