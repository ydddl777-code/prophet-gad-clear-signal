"""
Clear Signal - moment-by-moment measurements (listening desk, Phase 1).

The engine (engine.py) measures the whole song. This module measures the
same three things window by window, using the engine's own definitions and
its own 4-second windows, so the lanes on the results screen show where in
the song each whole-song measurement comes from:

  repetition  0..1  how close this window comes to being a copy of earlier
                    sound. Built from the same two similarities the engine
                    uses (spectral shape and harmony, 4-second windows,
                    earlier windows only, the neighbour skipped). 0 means a
                    similarity of 0.95 or less; 0.75 is the engine's "loose
                    repeat" line (0.98); 1 is its "near-exact copy" line (0.99).
  flatness    0..1  how little the loudness rises and falls inside the
                    window: 1 - (spread in dB / 6), floored at 0.
  low_end     0..1  share of the window's energy between 20 and 60 hertz,
                    the engine's sub-bass definition.

It also returns beat times (for bar numbers) and the song length. Nothing
here is estimated or filled in: if the song cannot be measured this way,
compute_timeline raises and the website says the timeline is missing.

    python3 timeline.py song.wav      -> prints JSON
"""
import json
import sys

import numpy as np
import librosa

SR = 22050
HOP = 512
WINDOW_S = 4.0          # the engine's repetition window
REP_FLOOR = 0.95        # similarity at or below this shows as no repetition
REP_TOP = 0.99          # the engine's "near-exact copy" line
FLAT_DB_FULL = 6.0      # loudness spread (dB) at which a window counts as not flat
MIN_WINDOWS = 6         # the engine needs at least ~24 seconds too


def _r(xs, nd=4):
    return [round(float(x), nd) for x in xs]


def compute_timeline(path):
    y, sr = librosa.load(path, sr=SR, mono=True)
    duration = float(len(y)) / sr

    frame_dt = HOP / sr
    win = max(1, int(round(WINDOW_S / frame_dt)))

    mel_db = librosa.power_to_db(
        librosa.feature.melspectrogram(y=y, sr=sr, n_mels=64, hop_length=HOP) + 1e-10)
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=HOP)
    rms = librosa.feature.rms(y=y, hop_length=HOP)[0]
    S = np.abs(librosa.stft(y, n_fft=4096, hop_length=HOP)) ** 2
    freqs = librosa.fft_frequencies(sr=sr, n_fft=4096)

    T = min(mel_db.shape[1], chroma.shape[1], len(rms), S.shape[1])
    K = T // win
    if K < MIN_WINDOWS:
        raise ValueError("song too short for a timeline")
    T = K * win

    def windows(x):
        return x[:, :T].reshape(x.shape[0], K, win).mean(axis=2)

    # Repetition: the engine's comparison, kept per window.
    W = windows(mel_db)
    C = windows(chroma)
    level = W.mean(axis=0)
    audible = level > (level.max() - 45.0)
    Wn = W - level
    A = Wn / (np.linalg.norm(Wn, axis=0, keepdims=True) + 1e-9)
    Cn = C / (np.linalg.norm(C, axis=0, keepdims=True) + 1e-9)
    sim_shape = A.T @ A
    sim_harm = Cn.T @ Cn
    repetition = np.zeros(K)
    for i in range(2, K):
        if not audible[i]:
            continue
        j = np.arange(0, i - 1)
        j = j[audible[j]]
        if j.size:
            best = float(np.max(np.minimum(sim_shape[i, j], sim_harm[i, j])))
            repetition[i] = np.clip((best - REP_FLOOR) / (REP_TOP - REP_FLOOR), 0.0, 1.0)

    # Dynamics: spread of loudness (dB) inside each window.
    rms_db = librosa.amplitude_to_db(np.maximum(rms[:T], 1e-10), ref=np.max)
    spread = rms_db.reshape(K, win).std(axis=1)
    flatness = 1.0 - np.minimum(1.0, spread / FLAT_DB_FULL)

    # Low-end: energy between 20 and 60 Hz, as a share of all energy.
    band = (freqs >= 20) & (freqs < 60)
    Sw = S[:, :T].reshape(S.shape[0], K, win).sum(axis=2)
    low_end = Sw[band].sum(axis=0) / (Sw.sum(axis=0) + 1e-9)

    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    _, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=HOP, units="time")

    return {
        "version": 1,
        "durationSeconds": round(duration, 2),
        "windowSeconds": round(win * frame_dt, 4),
        "windowStarts": _r([k * win * frame_dt for k in range(K)], 3),
        "repetition": _r(repetition),
        "flatness": _r(flatness),
        "lowEnd": _r(low_end),
        "beatTimes": _r(beats, 3),
    }


if __name__ == "__main__":
    print(json.dumps(compute_timeline(sys.argv[1])))
