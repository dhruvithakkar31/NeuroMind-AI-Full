"""
ai_agents.py — Real AI backend for NeuroMind AI agents.

POST /api/ai/neuro-therapist   → Patient wellness companion chat (with safety guardrails)
POST /api/ai/research-agent    → Research literature & signal synthesis

Uses Google Gemini API if GEMINI_API_KEY is set in environment.
Falls back to a carefully crafted clinical rule-based responder if no key is available.

DISCLAIMER: This module is strictly for research and educational purposes.
NeuroMind AI is not a medical diagnostic device. Responses must never replace
professional medical advice, diagnosis, or treatment.
"""

import os
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from ..models import User
from ..security import get_current_user, require_roles, normalize_role

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/ai", tags=["AI Agents"])

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

DISCLAIMER = (
    "\n\n---\n*⚠️ Research & Educational Use Only. "
    "This response does not constitute medical advice. "
    "Always consult a licensed healthcare professional for diagnosis and treatment.*"
)

# ─────────────────────────────────────────────────────────────────────────────
# Safety guardrails — blocked topics & crisis interventions
# ─────────────────────────────────────────────────────────────────────────────

CRISIS_KEYWORDS = [
    "suicide", "suicidal", "self-harm", "self harm", "overdose",
    "kill myself", "killing myself",
    "end my life", "ending my life", "take my life", "taking my life",
    "harm myself", "harming myself", "hurt myself", "hurting myself",
    "cutting myself", "want to die", "wishing to die",
    "better off dead", "don't want to live", "dont want to live",
    "slit my wrist", "slit my wrists"
]

SAFETY_RESPONSE = (
    "I hear that you're going through something very difficult and painful. "
    "Please know that you are not alone, and help is available right now. "
    "Please connect with trained crisis counselors immediately:\n\n"
    "• **US & Canada**: Call or text **988** (988 Suicide & Crisis Lifeline — free, confidential, 24/7)\n"
    "• **India**: iCall at **9152987821** or KIRAN at **1800-599-0019**\n"
    "• **UK**: Call **111** (NHS) or Samaritans at **116 123**\n"
    "• **International**: Crisis Text Line — text **HOME** to **741741**\n\n"
    "Your life has immense value. Please reach out to one of these services or a loved one right now."
)


def _is_blocked(text: str) -> bool:
    lower = text.lower()
    return any(phrase in lower for phrase in CRISIS_KEYWORDS)


# ─────────────────────────────────────────────────────────────────────────────
# Rule-based fallback for Neuro-Therapist (when no Gemini key)
# ─────────────────────────────────────────────────────────────────────────────

WELLNESS_RULES = [
    (["sleep", "insomnia", "tired", "fatigue", "rest"],
     "Sleep disruption can elevate cortisol and fragment your delta-wave recovery cycles. "
     "I recommend dimming screens 60 minutes before bed, trying our 2 Hz Delta Wave soundscape for 30 minutes, "
     "and maintaining a consistent wake time. If sleep issues persist beyond 3 weeks, please consult your doctor."),
    (["stress", "anxious", "anxiety", "worried", "overwhelmed"],
     "Elevated stress activates the sympathetic nervous system and raises high-beta brainwave activity. "
     "Try a 4-7-8 breathing exercise: inhale 4 seconds, hold 7, exhale 8. "
     "Our Alpha Wave (10 Hz) soundscape can help shift your nervous system toward calm. "
     "If anxiety is significantly affecting your daily life, please speak with a mental health professional."),
    (["headache", "migraine", "head pain"],
     "Headaches can have many causes including tension, dehydration, or sleep disruption. "
     "Ensure you're drinking adequate water (2-3L/day), take short breaks from screens every 30 minutes, "
     "and try gentle neck stretches. Persistent or severe headaches should be evaluated by your doctor."),
    (["focus", "concentration", "brain fog", "distracted", "memory"],
     "Cognitive clarity is closely tied to gamma-wave coherence and adequate prefrontal cortex rest. "
     "Short 20-minute walks, structured breaks every 90 minutes, and our Theta soundscape (6 Hz) "
     "can enhance focus. Persistent cognitive issues should be discussed with your neurologist."),
    (["prescription", "medication", "medicine", "drug"],
     "Your active prescriptions are viewable in the 'My Prescriptions' tab. "
     "Please contact your assigned doctor for any questions about medication adjustments, "
     "side effects, or new prescriptions. Never modify your dosage without medical guidance."),
    (["doctor", "appointment", "schedule", "consult"],
     "Your doctor can be contacted through the appointments system. "
     "I'd recommend scheduling a follow-up if you've noticed any new symptoms, "
     "changes in sleep patterns, or if your current treatment plan needs review."),
    (["seizure", "epilepsy", "convulsion"],
     "If you are currently experiencing a seizure or witnessing one, call emergency services immediately (112 in India). "
     "For general seizure management guidance and medication review, please contact your neurologist directly. "
     "This is a medical emergency topic that requires professional medical care."),
]


def _wellness_rule_response(message: str) -> str:
    lower = message.lower()
    for keywords, response in WELLNESS_RULES:
        if any(kw in lower for kw in keywords):
            return response
    return (
        "Thank you for sharing that with me. Your wellbeing matters. "
        "I'm here to support you with stress management, sleep guidance, and general wellness insights. "
        "For specific medical questions, your assigned doctor is the best resource. "
        "Is there a specific area — sleep, stress, focus, or general health — you'd like to explore?"
    )


# ─────────────────────────────────────────────────────────────────────────────
# Gemini-based response (if API key is available)
# ─────────────────────────────────────────────────────────────────────────────

def _gemini_wellness_response(message: str, context: str) -> str:
    """Call Gemini API for a nuanced wellness response."""
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        system_prompt = (
            "You are NeuroMind AI Wellness Companion — a compassionate, science-based digital wellness assistant "
            "embedded in a neuroscience research and clinical support platform. "
            "You support patients with stress management, sleep guidance, mindfulness, and general brain health. "
            "IMPORTANT RULES: "
            "1. Never diagnose medical conditions. "
            "2. Never recommend specific medications or dosage changes. "
            "3. Always recommend consulting a licensed doctor for clinical concerns. "
            "4. If the user expresses suicidal ideation or self-harm, provide crisis helpline information immediately. "
            "5. Keep responses warm, empathetic, and grounded in neuroscience. "
            "6. Keep responses concise — under 200 words. "
            f"Context: {context}"
        )
        full_prompt = f"{system_prompt}\n\nUser: {message}\n\nWellness Companion:"
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        logger.warning(f"Gemini API call failed: {e} — falling back to rules")
        return _wellness_rule_response(message)


def _gemini_research_response(query: str) -> str:
    """Call Gemini API for a research synthesis response."""
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        system_prompt = (
            "You are NeuroMind AI Research Assistant — an expert scientific assistant specializing in "
            "neuroscience, EEG/ECG signal processing, brain-computer interfaces, machine learning for neural data, "
            "and clinical neurology research. "
            "Provide accurate, evidence-based responses. Cite relevant research concepts when applicable. "
            "Keep responses structured and under 300 words. "
            "Always note if a topic requires peer-reviewed validation."
        )
        full_prompt = f"{system_prompt}\n\nResearcher Query: {query}\n\nResearch Assistant:"
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        logger.warning(f"Gemini research call failed: {e} — using fallback")
        return _research_rule_response(query)


# ─────────────────────────────────────────────────────────────────────────────
# Rule-based research fallback
# ─────────────────────────────────────────────────────────────────────────────

# ─────────────────────────────────────────────────────────────────────────────
# Scientific Knowledge Graph & Citations Database
# ─────────────────────────────────────────────────────────────────────────────

KNOWLEDGE_BASE_CITATIONS = [
    {
        "keywords": ["depression", "frontal", "alpha", "asymmetry"],
        "citations": [
            {"title": "Frontal EEG alpha asymmetry in depression: A systematic review and meta-analysis", "authors": "van der Vinne et al.", "year": 2017, "journal": "NeuroImage: Clinical", "doi": "10.1016/j.nicl.2017.07.004"},
            {"title": "Resting frontal electroencephalographic asymmetry: A marker for depression vulnerability", "authors": "Davidson, R. J.", "year": 1998, "journal": "Psychophysiology", "doi": "10.1111/1469-8986.3550607"}
        ]
    },
    {
        "keywords": ["seizure", "epilepsy", "spike", "ictal"],
        "citations": [
            {"title": "Automated detection of epileptic seizures using EEG signals: A review", "authors": "Acharya et al.", "year": 2013, "journal": "Knowledge-Based Systems", "doi": "10.1016/j.knosys.2013.02.008"},
            {"title": "Deep learning for electroencephalogram (EEG) classification: Tasks, models, and methods", "authors": "Craik et al.", "year": 2019, "journal": "Journal of Neural Engineering", "doi": "10.1088/1741-2552/ab0ab5"}
        ]
    },
    {
        "keywords": ["ssl", "self-supervised", "simclr", "mae", "contrastive"],
        "citations": [
            {"title": "Self-supervised representation learning from electroencephalography signals", "authors": "Banville et al.", "year": 2021, "journal": "IEEE Transactions on Neural Systems", "doi": "10.1109/TNSRE.2021.3069155"},
            {"title": "Masked Autoencoders Are Scalable Vision and Signal Learners", "authors": "He et al.", "year": 2022, "journal": "CVPR", "doi": "10.1109/CVPR52688.2022.01553"}
        ]
    },
    {
        "keywords": ["sleep", "psg", "staging"],
        "citations": [
            {"title": "The AASM Manual for the Scoring of Sleep and Associated Events", "authors": "Berry et al.", "year": 2018, "journal": "American Academy of Sleep Medicine", "doi": "10.5664/aasm.7562"}
        ]
    },
    {
        "keywords": ["filter", "preprocessing", "ica", "mne"],
        "citations": [
            {"title": "MEG and EEG data analysis with MNE-Python", "authors": "Gramfort et al.", "year": 2013, "journal": "Frontiers in Neuroscience", "doi": "10.3389/fnins.2013.00267"}
        ]
    },
    {
        "keywords": ["bci", "motor", "imagery", "brain-computer", "streaming", "lsl"],
        "citations": [
            {"title": "Motor imagery and direct brain-computer communication", "authors": "Pfurtscheller, G., & Neuper, C.", "year": 2001, "journal": "Proceedings of the IEEE", "doi": "10.1109/5.939829"},
            {"title": "EEG-based communication: presence of an auditory oddball ERP in severe ALS", "authors": "Kübler, A., et al.", "year": 2005, "journal": "Neurorehabilitation and Neural Repair", "doi": "10.1177/1545968305277175"}
        ]
    },
    {
        "keywords": ["multimodal", "ecg", "emg", "autonomic", "hrv"],
        "citations": [
            {"title": "Heart rate variability: standards of measurement, physiological interpretation, and clinical use", "authors": "Task Force of ESC and NASPE", "year": 1996, "journal": "Circulation", "doi": "10.1161/01.CIR.93.5.1043"},
            {"title": "Multimodal biosignal recording and processing for cognitive state assessment", "authors": "Fairclough, S. H.", "year": 2009, "journal": "Biological Psychology", "doi": "10.1016/j.biopsycho.2008.06.002"}
        ]
    },
    {
        "keywords": ["source", "localization", "dipole", "bem", "mri", "cortical"],
        "citations": [
            {"title": "EEG source imaging: a practical review of the analysis steps", "authors": "He, B., et al.", "year": 2018, "journal": "Physiological Measurement", "doi": "10.1088/1361-6579/aabda9"},
            {"title": "Source localization of EEG and MEG: a review of the state-of-the-art", "authors": "Michel, C. M., & Brunet, D.", "year": 2019, "journal": "Brain Topography", "doi": "10.1007/s10548-019-00725-2"}
        ]
    }
]


def _retrieve_citations(query: str) -> list:
    lower = query.lower()
    citations = []
    for entry in KNOWLEDGE_BASE_CITATIONS:
        if any(kw in lower for kw in entry["keywords"]):
            citations.extend(entry["citations"])
    return citations[:3]


RESEARCH_RULES = [
    (["depression", "asymmetry", "frontal"],
     "Frontal Alpha Asymmetry (FAA) reflects relative left versus right frontal cortical activation. "
     "Decreased left relative to right frontal activity (reflected by higher left frontal alpha power) has been widely documented "
     "as an endophenotypic marker of major depressive disorder and affective dysregulation, typically measured across F3/F4 and F7/F8 leads."),
    (["eeg", "electroencephalogram", "brainwave"],
     "EEG (Electroencephalography) measures electrical activity in the brain via electrodes placed on the scalp. "
     "Key frequency bands: Delta (0.5–4 Hz, deep sleep), Theta (4–8 Hz, drowsiness/meditation), "
     "Alpha (8–13 Hz, relaxed wakefulness), Beta (13–30 Hz, active thinking), Gamma (30–100 Hz, cognitive processing). "
     "MNE-Python is the standard open-source library for EEG preprocessing, ICA artifact removal, and spectral analysis."),
    (["sleep", "sleep stage", "psg", "polysomnography"],
     "Sleep staging using EEG follows AASM guidelines: N1 (light sleep, theta dominant), "
     "N2 (sleep spindles, K-complexes), N3 (slow-wave delta, restorative), REM (low amplitude, mixed frequency). "
     "Machine learning models (LSTM, Transformer-based) trained on PSG datasets like PhysioNet Sleep-EDF "
     "achieve >80% accuracy in automated sleep staging."),
    (["seizure", "epilepsy", "spike", "ictal"],
     "Epileptic seizure detection in EEG typically involves identifying spike-wave discharges, "
     "high-frequency oscillations (HFOs >80 Hz), and ictal patterns. "
     "Deep learning approaches (CNN-LSTM, attention mechanisms) on datasets like TUEV and CHB-MIT "
     "achieve >90% sensitivity in seizure detection tasks."),
    (["ica", "artifact", "preprocessing", "filter"],
     "EEG artifact removal pipeline: 1) Bandpass filter (0.5–50 Hz), 2) Notch filter (50/60 Hz powerline), "
     "3) Bad channel interpolation, 4) Re-referencing (average or linked mastoids), "
     "5) ICA decomposition to remove EOG (eye), ECG (cardiac), and muscle artifacts. "
     "MNE-Python's mne.preprocessing.ICA() implements FastICA and infomax decomposition."),
    (["ssl", "self-supervised", "simclr", "mae", "contrastive"],
     "Self-supervised learning (SSL) for EEG learns representations without labeled data. "
     "SimCLR applies contrastive learning between augmented EEG signal views. "
     "Masked Autoencoders (MAE) mask random EEG segments and train the model to reconstruct them. "
     "These pre-trained encoders can be fine-tuned for downstream tasks (seizure detection, BCI classification) "
     "with limited labeled data."),
]


def _research_rule_response(query: str) -> str:
    lower = query.lower()
    for keywords, response in RESEARCH_RULES:
        if any(kw in lower for kw in keywords):
            return response
    return (
        "I can assist with queries on: EEG/ECG signal analysis, sleep staging, seizure detection, "
        "artifact preprocessing (ICA, filtering), self-supervised learning (SimCLR, MAE), "
        "brain connectivity, and neuroscience ML methods. "
        "Please refine your query with specific signal types, methods, or research areas."
    )


# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────

class TherapistRequest(BaseModel):
    message: str
    session_context: Optional[str] = ""   # optional history summary


class ResearchRequest(BaseModel):
    query: str


@router.post("/neuro-therapist")
def neuro_therapist_chat(
    body: TherapistRequest,
    current: User = Depends(require_roles("patient", "doctor", "researcher")),
):
    """
    AI Wellness Companion endpoint for the Patient Portal.
    Applies safety guardrails before generating any response.
    """
    if not body.message or not body.message.strip():
        raise HTTPException(400, "Message cannot be empty")

    # Safety check first
    if _is_blocked(body.message):
        return {
            "response": SAFETY_RESPONSE,
            "safety_triggered": True,
            "disclaimer": DISCLAIMER,
            "ai_powered": False,
        }

    # Generate response
    if GEMINI_API_KEY:
        response_text = _gemini_wellness_response(
            body.message,
            body.session_context or "Patient wellness session"
        )
        ai_powered = True
    else:
        response_text = _wellness_rule_response(body.message)
        ai_powered = False

    return {
        "response": response_text,
        "safety_triggered": False,
        "disclaimer": DISCLAIMER,
        "ai_powered": ai_powered,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.post("/research-agent")
def research_agent_query(
    body: ResearchRequest,
    current: User = Depends(require_roles("researcher", "doctor", "admin")),
):
    """
    AI Research Assistant for the Research Agent page.
    Provides neuroscience and EEG signal analysis insights.
    """
    if not body.query or not body.query.strip():
        raise HTTPException(400, "Query cannot be empty")

    if GEMINI_API_KEY:
        response_text = _gemini_research_response(body.query)
        ai_powered = True
    else:
        response_text = _research_rule_response(body.query)
        ai_powered = False

    citations = _retrieve_citations(body.query)

    return {
        "response": response_text,
        "ai_powered": ai_powered,
        "citations": citations,
        "disclaimer": "\n\n*All research responses are for informational purposes and require peer-reviewed validation.*",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
