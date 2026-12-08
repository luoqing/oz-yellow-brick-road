"""Render offline game speech. Run --help for provider and casting options."""
import argparse
import asyncio
import base64
import json
import os
import shutil
import subprocess
import tempfile
import uuid
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
script = json.loads((HERE / "lines.json").read_text())

def doubao(row, speaker, path):
    delivery = script["cast"][row["role"]][1] + row["direction"]
    params = {"text": row["text"], "speaker": speaker,
              "audio_params": {"format": "mp3", "sample_rate": 24000, "speech_rate": row["rate"]},
              "additions": json.dumps({"context_texts": [delivery]}, ensure_ascii=False)}
    request = urllib.request.Request("https://openspeech.bytedance.com/api/v3/tts/unidirectional",
        data=json.dumps({"req_params": params}).encode(),
        headers={"Content-Type": "application/json", "X-Api-Key": os.environ["DOUBAO_TTS_API_KEY"],
                 "X-Api-Resource-Id": "seed-tts-2.0", "X-Api-Request-Id": str(uuid.uuid4())})
    with urllib.request.urlopen(request, timeout=90) as response, path.open("wb") as out:
        for line in response:
            if not line.strip():
                continue
            chunk = json.loads(line)
            if chunk.get("code") not in (0, 20000000):
                raise RuntimeError(chunk.get("message", str(chunk.get("code"))))
            if chunk.get("data"):
                out.write(base64.b64decode(chunk["data"], validate=True))
            if chunk["code"] == 20000000:
                break
    if path.stat().st_size == 0:
        raise RuntimeError("Incomplete speech stream")

async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider", choices=["edge", "doubao"])
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--only", nargs="+", metavar="LINE_ID")
    parser.add_argument("--speakers", type=Path, help="JSON mapping game roles to Doubao 2.0 speaker IDs")
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg"))
    parser.add_argument("--resume", action="store_true", help="Reuse previously completed outputs in this casting directory")
    args = parser.parse_args()
    rows = [r for r in script["lines"] if not args.only or r["id"] in args.only]
    if args.only and set(args.only) != {r["id"] for r in rows}:
        parser.error("Unknown line ID")
    if not args.ffmpeg:
        parser.error("Install ffmpeg or specify --ffmpeg")
    args.out.mkdir(parents=True, exist_ok=True)
    speakers = {}
    if args.provider == "doubao":
        if not os.getenv("DOUBAO_TTS_API_KEY") or not args.speakers:
            parser.error("Set DOUBAO_TTS_API_KEY and provide --speakers")
        speakers = json.loads(args.speakers.read_text())
        if any(not speakers.get(r["role"]) for r in rows):
            parser.error("Missing speaker for a selected role")
    else:
        import edge_tts

    limit = asyncio.Semaphore(3 if args.provider == "edge" else 1)
    async def render(row):
        target = args.out / (row["id"] + ".m4a")
        web = target.with_suffix(".mp3")
        if args.resume and target.exists() and web.exists():
            return
        async with limit:
            with tempfile.TemporaryDirectory(dir=args.out) as temp:
                mp3, aac = Path(temp)/"speech.mp3", Path(temp)/"speech.m4a"
                if args.provider == "doubao":
                    await asyncio.to_thread(doubao, row, speakers[row["role"]], mp3)
                else:
                    voice = script["cast"][row["role"]][0]
                    beats = row.get("beats", [row])
                    inputs, filters = [], []
                    for i, beat in enumerate(beats):
                        part = Path(temp) / f"beat-{i}.mp3"
                        for attempt in range(3):
                            try:
                                phrase = edge_tts.Communicate(beat["text"], voice, rate=f'{beat["rate"]:+d}%',
                                                              pitch=f'{beat["pitch"]:+d}Hz')
                                await phrase.save(str(part))
                                break
                            except Exception:
                                if attempt == 2:
                                    raise
                                await asyncio.sleep(2 ** attempt)
                        inputs.extend(["-i", str(part)])
                        pause = beat.get("pause_ms", 0) / 1000
                        filters.append(f"[{i}:a]areverse,silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.09,areverse,apad=pad_dur={pause}[b{i}]")
                    if len(beats) == 1:
                        part.replace(mp3)
                    else:
                        labels = "".join(f"[b{i}]" for i in range(len(beats)))
                        graph = ";".join(filters) + f";{labels}concat=n={len(beats)}:v=0:a=1[out]"
                        pcm = Path(temp) / "performance.wav"
                        subprocess.run([args.ffmpeg, "-v", "error", "-xerror", *inputs, "-filter_complex", graph,
                                        "-map", "[out]", str(pcm)], check=True)
                        mp3 = pcm
                subprocess.run([args.ffmpeg,"-loglevel","error","-xerror","-i",str(mp3),"-vn","-c:a","aac",
                                "-b:a","80k","-movflags","+faststart",str(aac)], check=True)
                if mp3.suffix == ".mp3":
                    mp3.replace(web)
                else:
                    subprocess.run([args.ffmpeg, "-loglevel", "error", "-i", str(mp3), "-c:a", "libmp3lame",
                                    "-b:a", "80k", "-y", str(web)], check=True)
                aac.replace(target)
                print(row["id"], row["role"], flush=True)
    await asyncio.gather(*(render(row) for row in rows))

if __name__ == "__main__":
    asyncio.run(main())
