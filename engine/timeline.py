"""
Clear Signal - moment-by-moment measurements (Phase 1 timeline).

Splits a song into short windows and measures, for each window, the same
three things the whole-song scores are built from:

  repetition  0..1  how closely this window repeats sound heard elsewhere
                    in the song (1 = an almost exact repeat)
  flatness    0..1  how little the loudness rises and falls inside the
                    window (1 = no rise and fall at all)
  low_end     0..1  share of the window's energy under 60 hertz

It also returns the beat times (for bar numbers) and the song length.
Every value is measured from the audio. Nothing here is estimated or
invented: if a value cannot be measured the whole timeline is left out
and the website says so.

Used by the engine service (import compute_timeline) or on its own:
    python3 timeline.py song.wav      -> prints JSON
"""
import json
import sys

import numpy as np
import librosa

SR = 22050
HOP = 512
WINDOW_S = 2.0          # one lane cell per two seconds
SUBBASS_HZ = 60.0
FLAT_DB_FULL = 6.0      # a window whose loudness spread is 6 dB or more counts as not flat
REPEAT_DIST = 0.35     # feature distance at which two windows stop counting as a repeat
MIN_GAP_S = 4.0         # a repeat must come from at least this far away in the song


def _windows(n_frames, frames_per_window):
    starts = list(range(0, n_frames, frames_per_window))
    return [(s, min(n_frames, s + frames_per_window)) for s in starts]


def _round(xs, nd=4):
    return [round(float(x), nd) for x in xs]


def compute_timeline(path=None, y=None, sr=None):
    if y is None:
        y, sr = librosa.load(path, sr=SR, mono=True)
    elif sr != SR:
        y = librosa.resample(y, orig_sr=sr, target_sr=SR)
        sr = SR
    duration = float(len(y)) / sr
    if duration < WINDOW_S * 2:
        raise ValueError("song too short for a timeline")

    fpw = max(1, int(round(WINDOW_S * sr / HOP)))

    # Loudness per frame, in decibels.
    rms = librosa.feature.rms(y=y, hop_length=HOP)[0]
    db = librosa.amplitude_to_db(np.maximum(rms, 1e-10), ref=np.max)

    # Energy below 60 Hz per frame.
    S = np.abs(librosa.stft(y, n_fft=4096, hop_length=HOP)) ** 2
    freqs = librosa.fft_frequencies(sr=sr, n_fft=4096)
    sub = S[freqs < SUBBASS_HZ].sum(axis=0)
    total = S.sum(axis=0) + 1e-12

    # Sound "fingerprint" per frame: harmony (chroma) and tone colour (MFCC).
    chroma = librosa.feature.chroma_stft(S=S, sr=sr, n_fft=4096, hop_length=HOP)
    mfcc = librosa.feature.mfcc(S=librosa.power_to_db(librosa.feature.melspectrogram(S=S, sr=sr)), n_mfcc=13)

    n = min(len(db), S.shape[1], chroma.shape[1], mfcc.shape[1])
    wins = _windows(n, fpw)

    feats = []
    flatness, low_end = [], []
    for a, b in wins:
        seg_db = db[a:b]
        spread = float(np.std(seg_db)) if b - a > 1 else 0.0
        flatness.append(1.0 - min(1.0, spread / FLAT_DB_FULL))
        low_end.append(float(sub[a:b].sum() / total[a:b].sum()))
        c = chroma[:, a:b].mean(axis=1)
        c = c / (c.sum() + 1e-9)
        f = np.concatenate([c * 3.0, mfcc[1:, a:b].mean(axis=1) / 40.0])
        feats.append(f)

    # How close each window comes to any window at least MIN_GAP_S away.
    # Distance is absolute (not relative to this song), so a song that
    # repeats one sound all the way through reads as repetitive everywhere.
    F = np.array(feats)
    D = np.sqrt(((F[:, None, :] - F[None, :, :]) ** 2).sum(axis=2))
    gap = int(np.ceil(MIN_GAP_S / WINDOW_S))
    repetition = []
    for i in range(len(wins)):
        mask = np.ones(len(wins), dtype=bool)
        mask[max(0, i - gap + 1): i + gap] = False
        d = float(D[i][mask].min()) if mask.any() else float("inf")
        repetition.append(float(np.exp(-(d / REPEAT_DIST) ** 2)))

    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, hop_length=HOP, units="time")
    tempo = float(np.atleast_1d(tempo)[0])

    starts = [round(a * HOP / sr, 3) for a, _ in wins]
    return {
        "version": 1,
        "durationSeconds": round(duration, 3),
        "windowSeconds": WINDOW_S,
        "windowStarts": starts,
        "repetition": _round(repetition),
        "flatness": _round(flatness),
        "lowEnd": _round(low_end),
        "tempoBpm": round(tempo, 1),
        "beatTimes": _round(beats, 3),
    }


if __name__ == "__main__":
    print(json.dumps(compute_timeline(sys.argv[1])))
