"""SimCLR Self-Supervised Learning for EEG signals.

Provides:
- EEGEncoder: 1D CNN encoder for EEG segments
- nt_xent_loss: NT-Xent contrastive loss
- apply_eeg_augmentation: EEG-specific augmentations (numpy)
- train_simclr_background: background training function (called from endpoint)
"""

import os
import logging
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader

logger = logging.getLogger(__name__)


# ============================================================================
# EEG Encoder (1D CNN)
# ============================================================================

class EEGEncoder(nn.Module):
    """1D CNN encoder for EEG segments.

    Input shape: (batch, n_channels, sample_length)
    Output: (hidden_repr, embedding) - both (batch, embedding_dim)
    """

    def __init__(self, n_channels: int = 8, sample_length: int = 320, embedding_dim: int = 128):
        super().__init__()
        self.n_channels = n_channels
        self.sample_length = sample_length
        self.embedding_dim = embedding_dim

        self.conv = nn.Sequential(
            nn.Conv1d(n_channels, 32, kernel_size=7, stride=2, padding=3),
            nn.BatchNorm1d(32),
            nn.ReLU(),
            nn.MaxPool1d(2),
            nn.Conv1d(32, 64, kernel_size=5, stride=2, padding=2),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.MaxPool1d(2),
            nn.Conv1d(64, 128, kernel_size=3, stride=1, padding=1),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.AdaptiveAvgPool1d(1),
        )
        self.fc = nn.Linear(128, embedding_dim)

    def forward(self, x):
        h = self.conv(x)
        h = h.squeeze(-1)
        z = self.fc(h)
        return h, z


# ============================================================================
# NT-Xent Contrastive Loss
# ============================================================================

def nt_xent_loss(z1: torch.Tensor, z2: torch.Tensor, temperature: float = 0.5) -> torch.Tensor:
    """Normalized Temperature-scaled Cross Entropy Loss (SimCLR).

    z1, z2: embeddings of two augmented views - (batch_size, embedding_dim)
    """
    batch_size = z1.shape[0]
    if batch_size == 1:
        return torch.tensor(0.0, requires_grad=True, device=z1.device)

    z = torch.cat([z1, z2], dim=0)
    z = F.normalize(z, dim=1)

    sim = torch.matmul(z, z.T) / temperature

    sim_mask = torch.eye(2 * batch_size, dtype=torch.bool, device=z.device)
    sim.masked_fill_(sim_mask, -1e9)

    labels = torch.cat([
        torch.arange(batch_size, 2 * batch_size),
        torch.arange(batch_size),
    ], dim=0).to(z.device)

    loss = F.cross_entropy(sim, labels)
    return loss


# ============================================================================
# EEG Augmentations (numpy-based, applied in dataloader)
# ============================================================================

def apply_eeg_augmentation(data: np.ndarray, aug_configs: list) -> np.ndarray:
    """Apply augmentations to a single EEG segment.

    data: numpy array shape (n_channels, n_samples)
    aug_configs: list of dicts like {"name": "amplitude_scale", "params": {...}}
    """
    result = data.copy().astype(np.float32)
    for aug in aug_configs:
        if not isinstance(aug, dict):
            continue
        name = aug.get("name")
        params = aug.get("params", {}) or {}

        if name == "random_crop":
            crop_ratio = float(params.get("crop_ratio", 0.8))
            n_samples = result.shape[1]
            crop_samples = int(n_samples * crop_ratio)
            if crop_samples < 1 or crop_samples > n_samples:
                continue
            start_crop = int(np.random.randint(0, max(1, n_samples - crop_samples + 1)))
            cropped = result[:, start_crop:start_crop + crop_samples]
            padded = np.zeros_like(result)
            padded[:, start_crop:start_crop + crop_samples] = cropped
            result = padded

        elif name == "amplitude_scale":
            scale_min = float(params.get("scale_min", 0.8))
            scale_max = float(params.get("scale_max", 1.2))
            scale = float(np.random.uniform(scale_min, scale_max))
            result = result * scale

        elif name == "gaussian_noise":
            noise_std = float(params.get("noise_std", 0.1))
            signal_std = float(np.std(result))
            if signal_std > 0:
                noise = np.random.normal(0, noise_std * signal_std, result.shape).astype(np.float32)
                result = result + noise

        elif name == "channel_dropout":
            drop_prob = float(params.get("drop_prob", 0.2))
            n_channels = result.shape[0]
            mask = np.random.random(n_channels) < drop_prob
            result[mask, :] = 0

        elif name == "time_mask":
            mask_prob = float(params.get("mask_prob", 0.1))
            mask_length = int(params.get("mask_length", 50))
            n_samples = result.shape[1]
            if mask_length >= n_samples:
                continue
            n_masks = max(1, int(n_samples * mask_prob / mask_length))
            for _ in range(n_masks):
                mask_start = int(np.random.randint(0, max(1, n_samples - mask_length + 1)))
                result[:, mask_start:mask_start + mask_length] = 0

    return result


# ============================================================================
# EEG Dataset for SimCLR (returns 2 augmented views per segment)
# ============================================================================

class EEGSegmentDataset(Dataset):
    """EEG segment dataset for SimCLR. Returns (view1, view2) per segment."""

    def __init__(self, segments: np.ndarray, augmentations: list):
        """
        segments: numpy array shape (n_segments, n_channels, n_samples)
        augmentations: list of augmentation configs
        """
        self.segments = segments
        self.augmentations = augmentations

    def __len__(self):
        return len(self.segments)

    def __getitem__(self, idx):
        seg = self.segments[idx]
        view1 = apply_eeg_augmentation(seg, self.augmentations)
        view2 = apply_eeg_augmentation(seg, self.augmentations)
        return (
            torch.from_numpy(view1).float(),
            torch.from_numpy(view2).float(),
        )


# ============================================================================
# Background Training Function
# ============================================================================

def train_simclr_background(
    job_id: int,
    recording_id: int,
    config: dict,
):
    """Run SimCLR training in a background thread.

    Updates Job row in DB with progress + final status.
    Saves checkpoint to ../models/ when done.
    """
    import mne
    from app.database import SessionLocal
    from app.models import Job, Recording
    from app.audit_service import log_event

    db = SessionLocal()
    device = torch.device("cpu")

    try:
        seed = int(config.get("random_seed", 42))
        torch.manual_seed(seed)
        np.random.seed(seed)

        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            logger.error(f"Job #{job_id} not found")
            return
        job.status = "running"
        job.progress = 0.0
        job.message = "Loading EEG data..."
        db.commit()

        # 1. Load recording
        rec = db.query(Recording).filter(Recording.id == recording_id).first()
        if not rec:
            job.status = "failed"
            job.message = f"Recording #{recording_id} not found"
            db.commit()
            return

        if not os.path.exists(rec.storage_path):
            job.status = "failed"
            job.message = f"File missing: {rec.storage_path}"
            db.commit()
            return

        raw = mne.io.read_raw_edf(rec.storage_path, preload=True, verbose="ERROR")
        sf = float(raw.info["sfreq"])
        n_total = int(raw.n_times)

        # 2. Channel selection
        types = raw.get_channel_types()
        all_eeg = [raw.ch_names[i] for i in range(len(raw.ch_names)) if types[i] == "eeg"]

        channels_str = config.get("channels")
        if channels_str:
            requested = [c.strip() for c in channels_str.split(",") if c.strip()]

            def _norm(s):
                return s.rstrip(".").rstrip("_").strip().upper()

            picks = []
            for req_ch in requested:
                req_norm = _norm(req_ch)
                for ec in all_eeg:
                    if _norm(ec) == req_norm and ec not in picks:
                        picks.append(ec)
                        break
            if not picks:
                picks = all_eeg[:8]
        else:
            picks = all_eeg[:8]

        if not picks:
            job.status = "failed"
            job.message = "No EEG channels"
            db.commit()
            return

        # 3. Extract segments
        segment_sec = float(config.get("segment_sec", 2.0))
        segment_samples = int(segment_sec * sf)
        n_segments = n_total // segment_samples

        if n_segments < 2:
            job.status = "failed"
            job.message = f"Too few segments ({n_segments}). Need >= 2 for SimCLR."
            db.commit()
            return

        max_segments = 500
        n_segments = min(n_segments, max_segments)

        ch_to_idx = {ch: int(i) for i, ch in enumerate(raw.ch_names)}
        picks_idx = [ch_to_idx[ch] for ch in picks if ch in ch_to_idx]

        segments = []
        for seg_i in range(n_segments):
            start = seg_i * segment_samples
            stop = start + segment_samples
            data = raw.get_data(picks=picks_idx, start=start, stop=stop)
            segments.append((data * 1e6).astype(np.float32))

        segments_array = np.stack(segments)
        logger.info(f"SimCLR training: {n_segments} segments, {len(picks)} channels, {segment_samples} samples/segment")

        job.message = f"Loaded {n_segments} segments. Initializing model..."
        db.commit()

        # 4. Initialize model
        embedding_dim = int(config.get("embedding_dim", 128))
        model = EEGEncoder(
            n_channels=len(picks),
            sample_length=segment_samples,
            embedding_dim=embedding_dim,
        ).to(device)

        # 5. Create dataloader
        batch_size = int(config.get("batch_size", 32))
        augmentations = config.get("augmentations", [])
        dataset = EEGSegmentDataset(segments_array, augmentations)
        dataloader = DataLoader(
            dataset,
            batch_size=min(batch_size, n_segments),
            shuffle=True,
            drop_last=True,
        )

        # 6. Optimizer
        lr = float(config.get("learning_rate", 1e-3))
        optimizer = torch.optim.Adam(model.parameters(), lr=lr)

        temperature = float(config.get("temperature", 0.5))
        epochs = int(config.get("epochs", 10))

        # 7. Training loop
        loss_history = []
        for epoch in range(epochs):
            # Check for cancellation
            db.refresh(job)
            if job.status == "cancelled":
                logger.info(f"SimCLR training job #{job_id} cancelled")
                return

            epoch_losses = []
            for batch_idx, (view1, view2) in enumerate(dataloader):
                view1 = view1.to(device)
                view2 = view2.to(device)

                _, z1 = model(view1)
                _, z2 = model(view2)

                loss = nt_xent_loss(z1, z2, temperature=temperature)

                optimizer.zero_grad()
                loss.backward()
                optimizer.step()

                epoch_losses.append(float(loss.item()))

            avg_loss = float(np.mean(epoch_losses)) if epoch_losses else 0.0
            loss_history.append({"epoch": epoch + 1, "loss": avg_loss})

            progress = (epoch + 1) / epochs * 100
            job.progress = float(progress)
            job.message = f"Epoch {epoch+1}/{epochs} - loss={avg_loss:.4f}"
            db.commit()
            logger.info(f"SimCLR job #{job_id}: Epoch {epoch+1}/{epochs}, loss={avg_loss:.4f}")

        # 8. Save checkpoint
        models_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "models")
        os.makedirs(models_dir, exist_ok=True)
        checkpoint_path = os.path.join(models_dir, f"simclr_job{job_id}.pt")

        torch.save({
            "model_state_dict": model.state_dict(),
            "config": config,
            "n_channels": len(picks),
            "sample_length": segment_samples,
            "embedding_dim": embedding_dim,
            "channels": picks,
            "recording_id": recording_id,
            "loss_history": loss_history,
            "final_loss": loss_history[-1]["loss"] if loss_history else None,
            "job_id": job_id,
        }, checkpoint_path)

        # 9. Mark job as completed
        job.status = "completed"
        job.progress = 100.0
        job.message = f"Training completed. Checkpoint: {checkpoint_path}"
        db.commit()

        try:
            log_event(
                db, "MODEL_TRAINING_COMPLETED", "model", job_id, None,
                entity_name=f"simclr_job{job_id}",
                summary=f"SimCLR training job #{job_id} completed. Final loss: {loss_history[-1]['loss']:.4f}",
                metadata_json={
                    "checkpoint_path": checkpoint_path,
                    "epochs": epochs,
                    "final_loss": loss_history[-1]["loss"] if loss_history else None,
                    "n_segments": n_segments,
                    "n_channels": len(picks),
                    "embedding_dim": embedding_dim,
                    "loss_history": loss_history,
                },
            )
        except Exception as e:
            logger.warning(f"Audit log failed (non-critical): {e}")
            db.rollback()

        logger.info(f"SimCLR training job #{job_id} completed. Checkpoint: {checkpoint_path}")

    except Exception as e:
        logger.exception(f"SimCLR training job #{job_id} failed")
        try:
            db.rollback()
            job = db.query(Job).filter(Job.id == job_id).first()
            if job:
                job.status = "failed"
                job.message = f"Training failed: {str(e)[:500]}"
                db.commit()
            try:
                log_event(
                    db, "MODEL_TRAINING_FAILED", "model", job_id, None,
                    summary=f"SimCLR training job #{job_id} failed: {str(e)[:200]}",
                    severity="ERROR",
                )
            except Exception:
                db.rollback()
        except Exception:
            pass
    finally:
        db.close() 