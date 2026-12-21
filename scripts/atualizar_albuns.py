"""Atualiza data/albums.json com as fotos que estão nas pastas de photos/.

- Fotos novas numa pasta entram no álbum automaticamente (sem legenda).
- Fotos que já estavam no albums.json mantêm a legenda.
- Fotos apagadas da pasta saem do álbum.
- Uma pasta nova em photos/ vira um álbum novo (o título sai do nome da pasta).

Roda sozinho no GitHub a cada envio (veja .github/workflows/publicar-site.yml).
Também pode rodar no computador:  python3 scripts/atualizar_albuns.py
"""
import json
import pathlib
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "albums.json"
PHOTOS = ROOT / "photos"
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def nfc(s):
    return unicodedata.normalize("NFC", s)


def images_in(folder):
    if not folder.is_dir():
        return []
    files = [nfc(f.name) for f in folder.iterdir()
             if f.is_file() and f.suffix.lower() in IMAGE_EXT and not f.name.startswith(".")]
    return sorted(files, key=str.lower)


def title_from_slug(slug):
    return slug.replace("-", " ").replace("_", " ").strip().capitalize()


def main():
    data = json.loads(DATA.read_text(encoding="utf-8")) if DATA.exists() else {"albums": []}
    albums = data.setdefault("albums", [])
    known = {a["slug"] for a in albums}

    # Pastas novas viram álbuns novos
    if PHOTOS.is_dir():
        for folder in sorted(p for p in PHOTOS.iterdir() if p.is_dir()):
            slug = nfc(folder.name)
            if slug not in known:
                albums.append({"slug": slug, "title": title_from_slug(slug), "photos": []})
                known.add(slug)

    for album in albums:
        on_disk = images_in(PHOTOS / album["slug"])
        present = set(on_disk)
        listed = [p for p in album.get("photos", []) if nfc(p.get("file", "")) in present]
        listed_names = {nfc(p["file"]) for p in listed}
        new = [{"file": f} for f in on_disk if f not in listed_names]
        album["photos"] = listed + new
        if album.get("cover") and nfc(album["cover"]) not in present:
            del album["cover"]
        if new:
            print(f"{album['slug']}: {len(new)} foto(s) nova(s)")

    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
