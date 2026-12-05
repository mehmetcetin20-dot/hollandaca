"""
Podcast bölümünü metinden seslendirir (test sürümü: Microsoft Edge nöral sesleri, edge-tts).

Metin biçimi (podcast/bolum-*.md, iki '---' arasındaki kısım):
  **EMEL:** Türkçe cümle, içinde «Hollandaca kelime» olabilir
  **AHMET:** ...
  **[NL]** Hollandaca örnek (Fenna okur)
  (ara)        -> 2 sn sessizlik
  (kısa ara)   -> 0,6 sn sessizlik
«…» içindeki parçaları Türkçe sunucu değil Fenna okur, böylece Hollandaca doğru telaffuz edilir.

Kullanım:
  python -I -X utf8 scripts/podcast_tts.py podcast/bolum-06-de-het.md public/podcast/06-de-het.mp3
Gerekli: pip install edge-tts, ffmpeg (PATH'te)
Parçalar podcast/.cache/ içinde saklanır; metin değişince sadece değişen cümleler yeniden üretilir.
"""
import asyncio
import hashlib
import os
import re
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "podcast", ".cache")

VOICES = {"EMEL": "tr-TR-EmelNeural", "AHMET": "tr-TR-AhmetNeural", "NL": "nl-NL-FennaNeural"}
RATE = {"EMEL": "+0%", "AHMET": "+0%", "NL": "-8%", "NL_INLINE": "+0%"}
GAP_TURN_MS = 280  # konuşmacılar arası
GAP_NL_MS = 420  # Hollandaca örnek satırından önce/sonra biraz daha nefes
GAP_INLINE_MS = 60  # cümle içinde Türkçe ↔ Hollandaca geçişi
GAP_SENT_MS = 230  # aynı konuşmacının iki cümlesi arası (Edge kendi başına ~1 sn duruyor, çok uzun)
GAP_EXAMPLE_MS = 550  # Hollandaca örnek listesinde kelimeler arası ("de man. de vrouw.")
PAUSES = {"(ara)": 2000, "(kısa ara)": 600}
SENT = re.compile(r"(?<=[.!?…])\s+")


def parse(path):
    """Her konuşma satırını cümlelere böler; her cümle ayrı seslendirilir, aradaki boşluğu biz koyarız."""
    text = open(path, encoding="utf-8").read()
    parts = text.split("\n---\n")
    body = parts[1] if len(parts) >= 3 else text
    items = []  # ("say", speaker, [(voice_key, text, gap_before_ms), ...]) | ("pause", ms)
    for raw in body.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line in PAUSES:
            items.append(("pause", PAUSES[line]))
            continue
        m = re.match(r"^\*\*(EMEL|AHMET):\*\*\s*(.+)$", line)
        if m:
            who, t = m.group(1), m.group(2).replace("**", "")
            segs, prev = [], ""
            for i, chunk in enumerate(re.split(r"«([^»]+)»", t)):
                key = "NL_INLINE" if i % 2 else who
                pieces = [chunk.strip()] if i % 2 else SENT.split(chunk.strip())
                for p in pieces:
                    if not p or not re.search(r"\w", p):
                        continue
                    gap = 0 if not segs else GAP_SENT_MS if re.search(r"[.!?…:]$", prev) else GAP_INLINE_MS
                    segs.append((key, p, gap))
                    prev = p
            items.append(("say", who, segs))
            continue
        m = re.match(r"^\*\*\[NL\]\*\*\s*(.+)$", line)
        if m:
            words = [w for w in SENT.split(m.group(1).replace("**", "").strip()) if w]
            items.append(("say", "NL", [("NL", w, GAP_EXAMPLE_MS if j else 0) for j, w in enumerate(words)]))
            continue
        raise SystemExit(f"Anlaşılmayan satır: {raw!r}")
    return items


def seg_path(key, text):
    voice = VOICES["NL" if key.startswith("NL") else key]
    h = hashlib.sha1(f"{voice}|{RATE[key]}|{text}".encode("utf-8")).hexdigest()[:16]
    return os.path.join(CACHE, f"{h}.mp3"), voice


async def synth(key, text, sem):
    path, voice = seg_path(key, text)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    raw = path.replace(".mp3", "-raw.mp3")
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, voice, rate=RATE[key]).save(raw)
                # Baştaki ve sondaki sessizliği kırp: parçalar arası boşluğu biz koyuyoruz
                trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03"
                await asyncio.to_thread(
                    subprocess.run,
                    ["ffmpeg", "-loglevel", "error", "-y", "-i", raw,
                     "-af", f"{trim},areverse,{trim},areverse", "-c:a", "libmp3lame", "-b:a", "48k", path],
                    check=True,
                )
                os.remove(raw)
                return
            except Exception:
                if attempt == 3:
                    raise
                await asyncio.sleep(1.5 * (attempt + 1))


def silence(ms):
    path = os.path.join(CACHE, f"sil-{ms}.mp3")
    if not os.path.exists(path):
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
             "-t", f"{ms / 1000:.3f}", "-c:a", "libmp3lame", "-b:a", "48k", path],
            check=True,
        )
    return path


async def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    items = parse(src)
    sem = asyncio.Semaphore(4)
    segs = [s for it in items if it[0] == "say" for s in it[2]]
    await asyncio.gather(*(synth(k, t, sem) for k, t, _ in segs))

    files, prev = [], None
    for it in items:
        if it[0] == "pause":
            files.append(silence(it[1]))
            prev = None
            continue
        _, who, parts = it
        if prev is not None:
            files.append(silence(GAP_NL_MS if "NL" in (who, prev) else GAP_TURN_MS))
        for k, t, gap in parts:
            if gap:
                files.append(silence(gap))
            files.append(seg_path(k, t)[0])
        prev = who

    listfile = os.path.join(CACHE, "concat.txt")
    with open(listfile, "w", encoding="utf-8") as f:
        for p in files:
            f.write(f"file '{p.replace(os.sep, '/')}'\n")
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", listfile,
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "24000", "-ac", "1",
         "-c:a", "libmp3lame", "-b:a", "64k", out],
        check=True,
    )
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
        capture_output=True, text=True, check=True,
    ).stdout.strip())
    size = os.path.getsize(out) / 1024 / 1024
    print(f"Bitti: {out}  {int(dur // 60)} dk {int(dur % 60)} sn, {size:.1f} MB, {len(segs)} parça")


if __name__ == "__main__":
    asyncio.run(main())
