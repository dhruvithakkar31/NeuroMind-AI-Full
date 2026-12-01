"""MAE (Masked Autoencoder) Self-Supervised Learning for EEG signals.

Provides:
- MAEModel: encoder + decoder for masked EEG reconstruction
- train_mae_background: background training function
"""

import os
import logging
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader

logger = logging.getLogger(__name__)


class MAEModel(nn.Module):
    """Masked Autoencoder for EEG signals.

    Masks random time intervals, encodes the visible portion,
    and reconstructs the full signal. Loss is computed only on masked portions.
    """

    def __init__(self, n_channels=8, sample_length=320, embedding_dim=128, mask_ratio=0.5):
        super().__init__()
        self.n_channels = n_channels
        self.sample_length = sample_length
        self.embedding_dim = embedding_dim
        self.mask_ratio = mask_ratio

        # Encoder (same architecture as SimCLR EEGEncoder)
        self.encoder_conv = nn.Sequential(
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
        self.encoder_fc = nn.Linear(128, embedding_dim)

        # Decoder — reconstruct full signal from embedding
        self.decoder_fc = nn.Linear(embedding_dim, n_channels * sample_length)

    def forward(self, x):
        """Forward pass.

        Args:
            x: (batch, n_channels, sample_length)

        Returns:
            reconstruction: (batch, n_channels, sample_length)
            mask: (batch, 1, sample_length) — 1=visible, 0=masked
        """
        batch_size = x.shape[0]

        # Create random time-based mask
        mask = torch.ones(batch_size, 1, self.sample_length, device=x.device)
        n_mask = int(self.sample_length * self.mask_ratio)
        for b in range(batch_size):
            indices = torch.randperm(self.sample_length, device=x.device)[:n_mask]
            mask[b, 0, indices] = 0

        # Apply mask
        x_masked = x * mask

        # Encode
        h = self.encoder_conv(x_masked).squeeze(-1)
        z = self.encoder_fc(h)

        # Decode
        reconstruction = self.decoder_fc(z)
        reconstruction = reconstruction.view(batch_size, self.n_channels, self.sample_length)

        return reconstruction, mask

    def compute_loss(self, x, reconstruction, mask):
        """MSE loss on masked portions only."""
        inv_mask = 1 - mask
        masked_original = x * inv_mask
        masked_reconstruction = reconstruction * inv_mask
        return F.mse_loss(masked_reconstruction, masked_original, reduction="sum") / (inv_mask.sum() + 1e-8)


class EEGSegmentDatasetMAE(Dataset):
    """EEG dataset for MAE — returns single segment per item."""

    def __init__(self, segments):
        self.segments = segments

    def __len__(self):
        return len(self.segments)

    def __getitem__(self, idx):
        seg = self.segments[idx]
        return torch.from_numpy(seg).float()


def train_mae_background(job_id, recording_id, config):
    """Run MAE training in a background thread."""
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
            return
        job.status = "running"
        job.progress = 0.0
        job.message = "Loading EEG data..."
        db.commit()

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

        segment_sec = float(config.get("segment_sec", 2.0))
        segment_samples = int(segment_sec * sf)
        n_segments = n_total // segment_samples

        if n_segments < 2:
            job.status = "failed"
            job.message = f"Too few segments ({n_segments})."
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
        logger.info(f"MAE training: {n_segments} segments, {len(picks)} channels, {segment_samples} samples/segment")

        job.message = f"Loaded {n_segments} segments. Initializing MAE model..."
        db.commit()

        embedding_dim = int(config.get("embedding_dim", 128))
        mask_ratio = float(config.get("mask_ratio", 0.5))
        model = MAEModel(
            n_channels=len(picks),
            sample_length=segment_samples,
            embedding_dim=embedding_dim,
            mask_ratio=mask_ratio,
        ).to(device)

        batch_size = int(config.get("batch_size", 32))
        dataset = EEGSegmentDatasetMAE(segments_array)
        dataloader = DataLoader(dataset, batch_size=min(batch_size, n_segments), shuffle=True, drop_last=True)

        lr = float(config.get("learning_rate", 1e-3))
        optimizer = torch.optim.Adam(model.parameters(), lr=lr)
        epochs = int(config.get("epochs", 10))

        loss_history = []
        for epoch in range(epochs):
            db.refresh(job)
            if job.status == "cancelled":
                return

            epoch_losses = []
            for batch in dataloader:
                batch = batch.to(device)
                reconstruction, mask = model(batch)
                loss = model.compute_loss(batch, reconstruction, mask)

                optimizer.zero_grad()
                loss.backward()
                optimizer.step()
                epoch_losses.append(float(loss.item()))

            avg_loss = float(np.mean(epoch_losses)) if epoch_losses else 0.0
            loss_history.append({"epoch": epoch + 1, "loss": avg_loss})

            progress = (epoch + 1) / epochs * 100
            job.progress = float(progress)
            job.message = f"Epoch {epoch+1}/{epochs} - recon_loss={avg_loss:.4f}"
            db.commit()
            logger.info(f"MAE job #{job_id}: Epoch {epoch+1}/{epochs}, loss={avg_loss:.4f}")

        # Save checkpoint
        models_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "models")
        os.makedirs(models_dir, exist_ok=True)
        checkpoint_path = os.path.join(models_dir, f"mae_job{job_id}.pt")

        torch.save({
            "model_state_dict": model.state_dict(),
            "config": config,
            "n_channels": len(picks),
            "sample_length": segment_samples,
            "embedding_dim": embedding_dim,
            "mask_ratio": mask_ratio,
            "channels": picks,
            "recording_id": recording_id,
            "loss_history": loss_history,
            "final_loss": loss_history[-1]["loss"] if loss_history else None,
            "job_id": job_id,
            "algorithm": "MAE",
        }, checkpoint_path)

        job.status = "completed"
        job.progress = 100.0
        job.message = f"MAE training completed. Checkpoint: {checkpoint_path}"
        db.commit()

        try:
            log_event(db, "MODEL_TRAINING_COMPLETED", "model", job_id, None,
                entity_name=f"mae_job{job_id}",
                summary=f"MAE training job #{job_id} completed. Final loss: {loss_history[-1]['loss']:.4f}",
                metadata_json={
                    "checkpoint_path": checkpoint_path,
                    "epochs": epochs,
                    "final_loss": loss_history[-1]["loss"] if loss_history else None,
                    "n_segments": n_segments,
                    "n_channels": len(picks),
                    "embedding_dim": embedding_dim,
                    "mask_ratio": mask_ratio,
                    "loss_history": loss_history,
                    "algorithm": "MAE",
                })
        except Exception as e:
            logger.warning(f"Audit log failed: {e}")
            db.rollback()

        logger.info(f"MAE training job #{job_id} completed. Checkpoint: {checkpoint_path}")

    except Exception as e:
        logger.exception(f"MAE training job #{job_id} failed")
        try:
            db.rollback()
            job = db.query(Job).filter(Job.id == job_id).first()
            if job:
                job.status = "failed"
                job.message = f"Training failed: {str(e)[:500]}"
                db.commit()
            try:
                log_event(db, "MODEL_TRAINING_FAILED", "model", job_id, None,
                    summary=f"MAE training job #{job_id} failed: {str(e)[:200]}",
                    severity="ERROR")
            except Exception:
                db.rollback()
        except Exception:
            pass
    finally:
        db.close()