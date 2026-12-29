# Recorded dialogue

Rivet Studio 0.4.0-rc.3 includes **720 synthetic speech clips**. Choose a scene, change the voice or language, then play it again. The player uses local files. It needs no speech model, account or network connection for these performances.

The [inventory](voice-inventory.csv) covers all ten scenes, including the five featured on the home screen. Each voice has 30 lines in each of Mandarin Chinese (`zh`), English (`en`) and Japanese (`ja`). The IDs are `salt`, `cedar`, `spark`, `luna`, `relay`, `pepper`, `amber` and `pip`. The [script](../studio/media/program.json) supplies the subtitles and the gaps for the person acting alongside the character.

## How the voices were made

We described eight fictional adult characters in writing. [Qwen3-TTS VoiceDesign 1.7B](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) produced a synthetic reference for each character. [Qwen3-TTS Base 0.6B](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base) used those references to render the dialogue. No user recordings, private voice profiles or recordings of actors were supplied as references. The production process targeted no real speaker.

We adjusted punctuation and pronunciation, selected takes and cleaned up some clip boundaries. Relay has light electronic processing. A line may use a phonetic spelling during synthesis while keeping its original subtitle. Pronunciation and expression can vary between languages. Listen to the scene before filming.

Playback uses mono FLAC files containing losslessly compressed 16-bit PCM at 24,000 samples per second. The bank excludes reference recordings, speaker embeddings, model weights, synthesis software and recordings imported by users.

## Verify the files

Each row identifies a line by `voice`, `scene`, `lang` and the one-based `line` number. Paths start at the repository root. The file size is in bytes. Divide `frames` by 24,000 for duration in seconds.

| Column | Bytes covered by SHA-256 |
|---|---|
| `sha256` | Entire distributed FLAC file, including the header |
| `pcm_sha256` | Decoded signed 16-bit little-endian mono samples, without a header |
| `wav_sha256` | Entire source WAV before compression, retained for provenance |

Run this from the repository root with Python 3.9 or newer. It checks all file hashes and reports missing, duplicate or unexpected paths. No audio plays.

```python
import csv
import hashlib
from pathlib import Path

with Path("docs/voice-inventory.csv").open(encoding="utf-8", newline="") as stream:
    rows = list(csv.DictReader(stream))
files = {r["file"] for r in rows}
actual = {p.as_posix() for p in Path("studio/media/audio").rglob("*") if p.is_file()}
keys = {(r["voice"], r["scene"], r["lang"], r["line"]) for r in rows}
if len(rows) != 720 or len(files) != 720 or len(keys) != 720 or files != actual:
    raise SystemExit("Unexpected inventory or audio files")
for r in rows:
    p = Path(r["file"])
    if p.is_symlink() or p.stat().st_size != int(r["bytes"]):
        raise SystemExit(f"Unexpected file: {p}")
    if hashlib.sha256(p.read_bytes()).hexdigest() != r["sha256"]:
        raise SystemExit(f"Hash mismatch: {p}")
print("Verified 720 FLAC files")
```

For an independent sample check, decode a clip to raw PCM with FFmpeg and compare the digest to `pcm_sha256`. This example uses the opening Japanese line of the pointing game.

```sh
ffmpeg -nostdin -v error -i studio/media/audio/relay/duel/ja/01.flac -map 0:a:0 -c:a pcm_s16le -f s16le - | shasum -a 256
```

## Production credits and reuse

The Qwen team at Alibaba published [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS). Production used the MLX Community BF16 conversions of [VoiceDesign](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16) and [Base](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16) with [MLX Audio](https://github.com/Neywa-Labs/mlx-audio). Transcription checks used [SenseVoiceSmall](https://huggingface.co/FunAudioLLM/SenseVoiceSmall) by iic (Alibaba Group) through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). See the [FunASR model license](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE) for the recognition model.

The Qwen model cards identify the weights as [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0). That label describes the models. It does not by itself grant rights to these scripts, audio files or any person's identity. For redistribution or adaptation, check the project's asset terms for the dialogue and any material you add. This inventory documents provenance and file integrity. It grants no additional rights and implies no endorsement by the tool authors.
