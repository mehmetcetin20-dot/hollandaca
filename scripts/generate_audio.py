"""
Tüm Hollandaca sesleri Microsoft Edge nöral sesleriyle üretir (ücretsiz, API anahtarı gerekmez).
Önce metinler toplanır (collect_texts.ts), sonra eksik MP3'ler public/audio/ içine yazılır.
Zaten var olan dosyalar atlanır: içerik değişince yalnız yeni metinler üretilir.

Kullanım:  npm run audio
Gerekli:   pip install edge-tts
"""
import asyncio
import json
import os
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
VOICES = {"F": "nl-NL-FennaNeural", "M": "nl-NL-MaartenNeural", "C": "nl-NL-ColetteNeural"}
RATE = {"word": "-5%", "sentence": "-8%"}
CONCURRENCY = 6


def fnv1a(s: str) -> str:
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def speech_text(text: str) -> str:
    # Ders örneklerindeki "opstaan → Ik sta op." gibi oklar/tireler duraklama olarak okunur
    return text.replace("→", ",").replace("—", ",")


async def make(item, sem, stats):
    path = os.path.join(OUT, fnv1a(f"{item['voice']}|{item['text']}") + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        stats["skip"] += 1
        return
    async with sem:
        for attempt in range(4):
            try:
                c = edge_tts.Communicate(speech_text(item["text"]), VOICES[item["voice"]], rate=RATE[item["kind"]])
                await c.save(path)
                stats["ok"] += 1
                done = stats["ok"] + stats["skip"]
                if stats["ok"] % 50 == 0:
                    print(f"  {done}/{stats['total']} ...", flush=True)
                return
            except Exception as e:  # ağ hatası → tekrar dene
                if attempt == 3:
                    stats["fail"].append((item["text"], str(e)))
                await asyncio.sleep(1.5 * (attempt + 1))


async def main():
    os.makedirs(OUT, exist_ok=True)
    subprocess.run(["node", os.path.join(ROOT, "scripts", "collect_texts.ts")], check=True)
    with open(os.path.join(ROOT, "scripts", "audio_texts.json"), encoding="utf-8") as f:
        items = json.load(f)
    stats = {"ok": 0, "skip": 0, "fail": [], "total": len(items)}
    sem = asyncio.Semaphore(CONCURRENCY)
    await asyncio.gather(*(make(i, sem, stats) for i in items))
    print(f"Bitti: {stats['ok']} yeni, {stats['skip']} zaten vardı, {len(stats['fail'])} hata")
    for t, e in stats["fail"][:10]:
        print("  HATA:", t, "→", e)
    sys.exit(1 if stats["fail"] else 0)


if __name__ == "__main__":
    asyncio.run(main())
