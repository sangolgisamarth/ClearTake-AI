from functools import lru_cache
from pathlib import Path
from threading import Lock

import numpy as np
import soundfile as sf
import torch
import torchaudio
from df.enhance import enhance, init_df

_lock = Lock()  # one job at a time on a CPU


@lru_cache(maxsize=1)
def _load():
    model, state, _ = init_df(post_filter=True)  # downloads the model on first use
    return model, state


def _gate(x: np.ndarray, rate: int) -> np.ndarray:
    """Turn down the pauses. x has shape (channels, samples)."""
    hop = rate // 100  # 10 ms
    n = x.shape[1]
    frames = -(-n // hop)
    padded = np.pad(x, ((0, 0), (0, frames * hop - n)))
    level = np.sqrt((padded.reshape(x.shape[0], frames, hop) ** 2).mean(axis=(0, 2)))
    threshold = np.percentile(level, 95) * 10 ** (-32 / 20)  # 32 dB below speech
    gain = np.where(level > threshold, 1.0, 0.15)  # about -16 dB in pauses
    # hold the gate open 150 ms around speech so word edges aren't cut
    gain = np.lib.stride_tricks.sliding_window_view(np.pad(gain, 15, mode="edge"), 31).max(axis=1)
    # fade over 50 ms to avoid clicks
    gain = np.convolve(np.pad(gain, 2, mode="edge"), np.ones(5) / 5, mode="valid")
    curve = np.interp(np.arange(n), np.arange(frames) * hop + hop / 2, gain)
    return (x * curve).astype(np.float32)


def clean(src: Path, dst: Path, limit_db: float | None) -> None:
    data, rate = sf.read(str(src), dtype="float32", always_2d=True)
    audio = torch.from_numpy(data.T.copy())
    with _lock:
        model, state = _load()
        if rate != state.sr():
            audio = torchaudio.functional.resample(audio, rate, state.sr())
        out = enhance(model, state, audio, atten_lim_db=limit_db)
    if limit_db is None:  # gentle mode skips the extra cleanup
        out = torchaudio.functional.highpass_biquad(out, state.sr(), 70.0)  # low rumble
        out = torch.from_numpy(_gate(out.numpy(), state.sr()))
    sf.write(str(dst), out.clamp(-1, 1).numpy().T, state.sr(), subtype="PCM_16")
