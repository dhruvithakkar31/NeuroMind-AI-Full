# backend/app/simulation.py
"""
Digital Twin simulation engine - Wilson-Cowan neural mass model.

Reference: Wilson & Cowan (1972) "Excitatory and inhibitory interactions
in localized populations of model neurons". Biophysical Journal.

This is a real computational neuroscience model. Output is SYNTHETIC
simulated activity (NOT real patient data). The frontend must label
it as "synthetic simulation output".
"""
from fastapi import APIRouter, HTTPException, Depends
from .security import require_roles
from pydantic import BaseModel, Field
from typing import List, Literal
from datetime import datetime, timezone
import numpy as np
import uuid

router = APIRouter(prefix="/api/simulation", tags=["simulation"], dependencies=[Depends(require_roles("doctor", "researcher", "admin"))])

# In-memory storage (replace with DB if persistent needed)
_configs = {}
_runs = {}

# Supported models
SIMULATION_MODELS = {
    "wilson_cowan": {
        "name": "Wilson-Cowan (2-population E/I)",
        "description": "Excitatory/Inhibitory neural mass model",
        "regions": ["Cortex"],
        "parameters": {
            "duration_sec": {"type": "number", "default": 5, "min": 0.5, "max": 60, "unit": "s"},
            "sampling_rate": {"type": "number", "default": 250, "min": 50, "max": 1000, "unit": "Hz"},
            "c_ee": {"type": "number", "default": 12.0, "min": 0, "max": 50, "unit": "mV"},
            "c_ei": {"type": "number", "default": 4.0, "min": 0, "max": 50, "unit": "mV"},
            "c_ie": {"type": "number", "default": 13.0, "min": 0, "max": 50, "unit": "mV"},
            "c_ii": {"type": "number", "default": 11.0, "min": 0, "max": 50, "unit": "mV"},
            "p_input": {"type": "number", "default": 1.5, "min": 0, "max": 10, "unit": "stim"},
            "theta": {"type": "number", "default": 1.0, "min": 0.1, "max": 5, "unit": "gain"},
            "tau_e": {"type": "number", "default": 0.01, "min": 0.001, "max": 0.1, "unit": "s"},
            "tau_i": {"type": "number", "default": 0.02, "min": 0.001, "max": 0.2, "unit": "s"},
            "noise_amp": {"type": "number", "default": 0.05, "min": 0, "max": 1, "unit": "relative"},
            "seed": {"type": "number", "default": 42, "min": 0, "max": 99999, "unit": "integer"},
        }
    },
    "jansen_rit": {
        "name": "Jansen-Rit (3-population)",
        "description": "Cortical column model (pyramidal, excitatory interneurons, inhibitory interneurons)",
        "regions": ["Cortex"],
        "parameters": {
            "duration_sec": {"default": 5, "min": 0.5, "max": 60, "unit": "s"},
            "sampling_rate": {"default": 250, "min": 50, "max": 1000, "unit": "Hz"},
            "c1": {"default": 135.0, "min": 0, "max": 200, "unit": "s^-1"},
            "c2": {"default": 108.0, "min": 0, "max": 200, "unit": "s^-1"},
            "c3": {"default": 33.75, "min": 0, "max": 200, "unit": "s^-1"},
            "c4": {"default": 33.75, "min": 0, "max": 200, "unit": "s^-1"},
            "p_input": {"default": 90.0, "min": 0, "max": 500, "unit": "pulses/s"},
            "seed": {"default": 42, "min": 0, "max": 99999, "unit": "integer"},
        }
    }
}


class SimulationConfig(BaseModel):
    model: Literal["wilson_cowan", "jansen_rit"] = "wilson_cowan"
    input_source: Literal["synthetic", "recording"] = "synthetic"
    recording_id: int | None = None
    brain_regions: List[str] = ["Cortex"]
    duration_sec: float = Field(5, gt=0, le=60)
    sampling_rate: float = Field(250, gt=50, le=1000)
    model_config = {"extra": "allow"}


def sigmoid(x: np.ndarray, theta: float) -> np.ndarray:
    """Wilson-Cowan sigmoid response function."""
    return 1.0 / (1.0 + np.exp(-x / theta))


def run_wilson_cowan(cfg: dict) -> dict:
    """Run Wilson-Cowan 2-population E/I simulation."""
    sr = float(cfg.get("sampling_rate", 250))
    dur = float(cfg.get("duration_sec", 5))
    dt = 1.0 / sr
    n_steps = int(dur / dt)

    c_ee = float(cfg.get("c_ee", 12.0))
    c_ei = float(cfg.get("c_ei", 4.0))
    c_ie = float(cfg.get("c_ie", 13.0))
    c_ii = float(cfg.get("c_ii", 11.0))
    p_input = float(cfg.get("p_input", 1.5))
    theta = float(cfg.get("theta", 1.0))
    tau_e = float(cfg.get("tau_e", 0.01))
    tau_i = float(cfg.get("tau_i", 0.02))
    noise_amp = float(cfg.get("noise_amp", 0.05))
    seed = int(cfg.get("seed", 42))

    rng = np.random.default_rng(seed)

    E = np.zeros(n_steps)
    I = np.zeros(n_steps)
    E[0] = 0.1
    I[0] = 0.05

    for t in range(1, n_steps):
        dE = (-E[t-1] + (1 - E[t-1]) * sigmoid(c_ee * E[t-1] - c_ei * I[t-1] + p_input, theta)) * (dt / tau_e)
        dI = (-I[t-1] + (1 - I[t-1]) * sigmoid(c_ie * E[t-1] - c_ii * I[t-1], theta)) * (dt / tau_i)
        noise_e = noise_amp * rng.standard_normal() * 0.01
        noise_i = noise_amp * rng.standard_normal() * 0.01
        E[t] = max(0, min(1, E[t-1] + dE + noise_e))
        I[t] = max(0, min(1, I[t-1] + dI + noise_i))

    t_arr = np.arange(n_steps) * dt
    return {
        "time": t_arr.tolist(),
        "signals": {
            "E (Excitatory)": E.tolist(),
            "I (Inhibitory)": I.tolist(),
            "E-I (Net)": (E - I).tolist()
        }
    }


def run_jansen_rit(cfg: dict) -> dict:
    """Run Jansen-Rit 3-population cortical column simulation."""
    sr = float(cfg.get("sampling_rate", 250))
    dur = float(cfg.get("duration_sec", 5))
    dt = 1.0 / sr
    n_steps = int(dur / dt)

    c1 = float(cfg.get("c1", 135.0))
    c2 = float(cfg.get("c2", 108.0))
    c3 = float(cfg.get("c3", 33.75))
    c4 = float(cfg.get("c4", 33.75))
    p_input = float(cfg.get("p_input", 90.0))
    seed = int(cfg.get("seed", 42))

    rng = np.random.default_rng(seed)

    A = 3.25
    B = 22.0
    a = 100.0
    b = 50.0
    v0 = 6.0
    e0 = 2.5

    def sigm(x):
        return 2 * e0 / (1 + np.exp(-x / v0))

    y0 = np.zeros(n_steps)
    y1 = np.zeros(n_steps)
    y2 = np.zeros(n_steps)
    y3 = np.zeros(n_steps)
    y4 = np.zeros(n_steps)
    y5 = np.zeros(n_steps)

    for t in range(1, n_steps):
        p_t = p_input + rng.standard_normal() * 30

        dy0 = y3[t-1]
        dy3 = A * a * sigm(y1[t-1] - y2[t-1]) - 2 * a * y3[t-1] - a*a * y0[t-1]

        dy1 = y4[t-1]
        dy4 = A * a * (p_t + c2 * sigm(c1 * y0[t-1])) - 2 * a * y4[t-1] - a*a * y1[t-1]

        dy2 = y5[t-1]
        dy5 = B * b * (c4 * sigm(c3 * y0[t-1])) - 2 * b * y5[t-1] - b*b * y2[t-1]

        y0[t] = y0[t-1] + dy0 * dt
        y1[t] = y1[t-1] + dy1 * dt
        y2[t] = y2[t-1] + dy2 * dt
        y3[t] = y3[t-1] + dy3 * dt
        y4[t] = y4[t-1] + dy4 * dt
        y5[t] = y5[t-1] + dy5 * dt

    t_arr = np.arange(n_steps) * dt
    return {
        "time": t_arr.tolist(),
        "signals": {
            "y0 (PSP)": y0.tolist(),
            "y1 (EPSP)": y1.tolist(),
            "y2 (IPSP)": y2.tolist(),
            "y0-y1-y2 (Output)": (y1 - y2).tolist(),
        }
    }


@router.get("/models")
async def list_models():
    """List available simulation models with their parameter schemas."""
    return {
        "models": [
            {
                "id": mid,
                "name": m["name"],
                "description": m["description"],
                "regions": m["regions"],
                "parameters": m["parameters"]
            }
            for mid, m in SIMULATION_MODELS.items()
        ]
    }


@router.get("/config")
async def get_config():
    """Get default config for a model."""
    model_id = list(_configs.keys())[-1] if _configs else None
    if not model_id:
        return {
            "config_id": None,
            "model": "wilson_cowan",
            "input_source": "synthetic",
            "brain_regions": ["Cortex"],
            "last_update": datetime.now(timezone.utc).isoformat(),
            "model_defaults": SIMULATION_MODELS["wilson_cowan"]["parameters"]
        }
    return {
        "config_id": model_id,
        **_configs[model_id],
        "last_update": datetime.now(timezone.utc).isoformat()
    }


@router.put("/config")
async def update_config(cfg: SimulationConfig):
    """Save a configuration."""
    if cfg.model not in SIMULATION_MODELS:
        raise HTTPException(status_code=422, detail=f"Unknown model: {cfg.model}")

    cfg_id = str(uuid.uuid4())
    cfg_dict = cfg.model_dump()
    cfg_dict["last_update"] = datetime.now(timezone.utc).isoformat()
    _configs[cfg_id] = cfg_dict
    return {"config_id": cfg_id, **cfg_dict}


@router.post("/run")
async def run_simulation(cfg: SimulationConfig):
    """Run a simulation and return real output samples."""
    if cfg.model not in SIMULATION_MODELS:
        raise HTTPException(status_code=422, detail=f"Unknown model: {cfg.model}")

    schema = SIMULATION_MODELS[cfg.model]["parameters"]
    cfg_dict = cfg.model_dump()

    for param_name, param_schema in schema.items():
        if param_name in cfg_dict:
            val = cfg_dict[param_name]
            if "min" in param_schema and val < param_schema["min"]:
                raise HTTPException(422, f"{param_name} below minimum ({param_schema['min']})")
            if "max" in param_schema and val > param_schema["max"]:
                raise HTTPException(422, f"{param_name} above maximum ({param_schema['max']})")

    import time
    t0 = time.time()

    if cfg.model == "wilson_cowan":
        result = run_wilson_cowan(cfg_dict)
    elif cfg.model == "jansen_rit":
        result = run_jansen_rit(cfg_dict)
    else:
        raise HTTPException(400, "Unknown model")

    elapsed = time.time() - t0

    run_id = str(uuid.uuid4())
    return {
        "run_id": run_id,
        "model": cfg.model,
        "model_name": SIMULATION_MODELS[cfg.model]["name"],
        "status": "completed",
        "started_at": datetime.now(timezone.utc).isoformat(),
        "execution_duration_sec": round(elapsed, 3),
        "n_samples": len(result["time"]),
        "brain_regions": cfg.brain_regions,
        "input_source": cfg.input_source,
        "is_synthetic": True,
        "timeline": result["time"],
        "signals": result["signals"],
        "disclaimer": "Synthetic simulation output. Not real physiological data."
    }