#!/usr/bin/env python3
"""Strukturprüfung für EPUB-3-Dateien (Teilmenge der EPUBCheck-Regeln, ohne Java).

Prüft u. a.:
  * ZIP: erste Datei `mimetype`, unkomprimiert, ohne Extra-Field, korrekter Inhalt, CRCs
  * container.xml → OPF, OPF-Metadaten (identifier, title, language, dcterms:modified)
  * Manifest ↔ ZIP-Inhalt, Spine-Referenzen, genau ein nav-Dokument, cover-image
  * Wohlgeformtheit aller XHTML/XML-Dateien, XHTML-Namespace, eindeutige IDs
  * Interne Links/Bilder existieren (inkl. Fragment-IDs), keine Remote-Ressourcen
  * `properties="mathml"` genau bei Kapiteln mit MathML
  * Typische Verschachtelungsfehler (Block in Inline, Listen-/Tabellenstruktur)

Aufruf: python3 tests/validate_epub.py datei.epub [--quiet]
Exit-Code 0 = keine Fehler.
"""
import posixpath
import re
import struct
import sys
import zipfile
import xml.etree.ElementTree as ET
from urllib.parse import unquote, urlparse

NS = {
    "opf": "http://www.idpf.org/2007/opf",
    "dc": "http://purl.org/dc/elements/1.1/",
    "xhtml": "http://www.w3.org/1999/xhtml",
    "ncx": "http://www.daisy.org/z3986/2005/ncx/",
    "ocf": "urn:oasis:names:tc:opendocument:xmlns:container",
    "mathml": "http://www.w3.org/1998/Math/MathML",
    "epub": "http://www.idpf.org/2007/ops",
}
X = "{%s}" % NS["xhtml"]
M = "{%s}" % NS["mathml"]
BLOCK = {"div", "p", "ul", "ol", "dl", "table", "figure", "figcaption", "blockquote", "pre", "hr", "aside",
         "section", "h1", "h2", "h3", "h4", "h5", "h6", "nav", "li", "tr", "td", "th", "caption"}
PHRASING_ONLY = {"p", "span", "a", "em", "strong", "b", "i", "u", "s", "small", "sub", "sup", "code", "abbr",
                 "cite", "q", "h1", "h2", "h3", "h4", "h5", "h6", "dfn", "mark", "kbd", "samp", "var", "bdi", "bdo"}
MEDIA = {".xhtml": "application/xhtml+xml", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
         ".png": "image/png", ".gif": "image/gif", ".svg": "image/svg+xml", ".ncx": "application/x-dtbncx+xml"}
NCNAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_.\-]*$")


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def error(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)


def check_zip(raw: bytes, rep: Report):
    if raw[:4] != b"PK\x03\x04":
        rep.error("Keine ZIP-Signatur am Dateianfang")
        return
    (method,) = struct.unpack("<H", raw[8:10])
    (name_len, extra_len) = struct.unpack("<HH", raw[26:30])
    name = raw[30:30 + name_len].decode("utf-8", "replace")
    if name != "mimetype":
        rep.error(f"Erste ZIP-Datei ist '{name}', nicht 'mimetype'")
    if method != 0:
        rep.error("mimetype ist komprimiert (muss STORE sein)")
    if extra_len != 0:
        rep.error("mimetype hat ein Extra-Field")
    content = raw[30 + name_len + extra_len:30 + name_len + extra_len + 20]
    if content != b"application/epub+zip":
        rep.error(f"mimetype-Inhalt falsch: {content!r}")


def resolve(base_dir, href):
    path = unquote(href.split("#", 1)[0])
    return posixpath.normpath(posixpath.join(base_dir, path)) if path else None


def check_nesting(root, fname, rep: Report, limit=[0]):
    def walk(el, ancestors):
        tag = el.tag.replace(X, "") if el.tag.startswith(X) else None
        if tag:
            if tag in BLOCK:
                bad = [a for a in ancestors if a in PHRASING_ONLY]
                if bad and not (tag in {"li", "tr", "td", "th", "caption"} and False):
                    rep.error(f"{fname}: <{tag}> innerhalb von <{bad[-1]}>")
            if tag in ("ul", "ol"):
                for c in el:
                    ct = c.tag.replace(X, "")
                    if ct != "li":
                        rep.error(f"{fname}: <{ct}> direkt in <{tag}>")
                if el.text and el.text.strip():
                    rep.error(f"{fname}: Text direkt in <{tag}>")
            if tag == "dl":
                kids = [c.tag.replace(X, "") for c in el]
                if kids and kids[0] not in ("dt", "div"):
                    rep.error(f"{fname}: <dl> beginnt mit <{kids[0]}> statt <dt>")
                if kids and kids[-1] == "dt":
                    rep.error(f"{fname}: <dl> endet mit <dt> ohne <dd>")
            if tag == "tr":
                for c in el:
                    if c.tag.replace(X, "") not in ("td", "th"):
                        rep.error(f"{fname}: <{c.tag.replace(X, '')}> direkt in <tr>")
            if tag in ("tbody", "thead", "tfoot"):
                for c in el:
                    if c.tag.replace(X, "") != "tr":
                        rep.error(f"{fname}: <{c.tag.replace(X, '')}> direkt in <{tag}>")
            if tag == "table":
                for c in el:
                    if c.tag.replace(X, "") not in ("caption", "colgroup", "thead", "tbody", "tfoot", "tr"):
                        rep.error(f"{fname}: <{c.tag.replace(X, '')}> direkt in <table>")
            if tag == "li" and ancestors and ancestors[-1] not in ("ul", "ol"):
                rep.error(f"{fname}: <li> außerhalb einer Liste (in <{ancestors[-1]}>)")
            if tag == "img" and "alt" not in el.attrib:
                rep.error(f"{fname}: <img> ohne alt")
            if tag == "a" and "a" in ancestors:
                rep.error(f"{fname}: verschachtelte Links")
            nxt = ancestors + [tag]
        else:
            nxt = ancestors
        for c in el:
            walk(c, nxt)

    walk(root, [])


def validate(path, quiet=False):
    rep = Report()
    raw = open(path, "rb").read()
    check_zip(raw, rep)
    try:
        z = zipfile.ZipFile(path)
    except zipfile.BadZipFile as e:
        rep.error(f"Ungültiges ZIP: {e}")
        return rep
    bad = z.testzip()
    if bad:
        rep.error(f"CRC-Fehler in {bad}")
    names = set(z.namelist())

    try:
        container = ET.fromstring(z.read("META-INF/container.xml"))
        rootfile = container.find(".//ocf:rootfile", NS).get("full-path")
    except Exception as e:  # noqa: BLE001
        rep.error(f"container.xml fehlerhaft: {e}")
        return rep
    if rootfile not in names:
        rep.error(f"OPF {rootfile} fehlt")
        return rep
    opf_dir = posixpath.dirname(rootfile)
    opf = ET.fromstring(z.read(rootfile))
    if opf.get("version") != "3.0":
        rep.error("package@version ist nicht 3.0")
    uid = opf.get("unique-identifier")
    md = opf.find("opf:metadata", NS)
    ident = md.find(f"dc:identifier[@id='{uid}']", NS)
    if ident is None or not (ident.text or "").strip():
        rep.error("dc:identifier für unique-identifier fehlt")
    for req in ("title", "language"):
        el = md.find(f"dc:{req}", NS)
        if el is None or not (el.text or "").strip():
            rep.error(f"dc:{req} fehlt oder leer")
    modified = [m for m in md.findall("opf:meta", NS) if m.get("property") == "dcterms:modified"]
    if len(modified) != 1 or not re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$", modified[0].text or ""):
        rep.error("dcterms:modified fehlt oder falsches Format")

    manifest = {}
    hrefs = {}
    for item in opf.find("opf:manifest", NS):
        iid, href, mt = item.get("id"), item.get("href"), item.get("media-type")
        if iid in manifest:
            rep.error(f"doppelte Manifest-ID {iid}")
        full = posixpath.normpath(posixpath.join(opf_dir, unquote(href)))
        props = set((item.get("properties") or "").split())
        manifest[iid] = {"href": full, "mt": mt, "props": props}
        hrefs[full] = iid
        if full not in names:
            rep.error(f"Manifest-Datei fehlt im ZIP: {full}")
        ext = posixpath.splitext(full)[1].lower()
        if ext in MEDIA and MEDIA[ext] != mt:
            rep.error(f"Media-Type {mt} passt nicht zu {full}")
    navs = [i for i, m in manifest.items() if "nav" in m["props"]]
    if len(navs) != 1:
        rep.error(f"Erwartet genau ein nav-Dokument, gefunden: {len(navs)}")
    for n in names:
        if n == "mimetype" or n.startswith("META-INF/") or n == rootfile or n.endswith("/"):
            continue
        if n not in hrefs:
            rep.error(f"Datei nicht im Manifest: {n}")
    spine = opf.find("opf:spine", NS)
    toc = spine.get("toc")
    if toc and toc not in manifest:
        rep.error("spine@toc verweist auf unbekannte ID")
    spine_ids = [i.get("idref") for i in spine]
    for i in spine_ids:
        if i not in manifest:
            rep.error(f"Spine-idref unbekannt: {i}")
    if not spine_ids:
        rep.error("Spine ist leer")

    ids_by_file = {}
    docs = {}
    for iid, m in manifest.items():
        if m["mt"] not in ("application/xhtml+xml", "application/x-dtbncx+xml"):
            continue
        data = z.read(m["href"])
        try:
            root = ET.fromstring(data)
        except ET.ParseError as e:
            rep.error(f"{m['href']}: nicht wohlgeformt: {e}")
            continue
        docs[m["href"]] = (root, m)
        ids = {}
        for el in root.iter():
            i = el.get("id")
            if i is None:
                continue
            if i in ids:
                rep.error(f"{m['href']}: doppelte ID '{i}'")
            ids[i] = True
            if m["mt"] == "application/xhtml+xml" and not NCNAME.match(i):
                rep.warn(f"{m['href']}: ID '{i}' ist kein XML-Name")
        ids_by_file[m["href"]] = ids

    for fname, (root, m) in docs.items():
        base = posixpath.dirname(fname)
        if m["mt"] == "application/xhtml+xml":
            if root.tag != X + "html":
                rep.error(f"{fname}: Wurzel ist nicht xhtml:html")
            if root.find(f"{X}head/{X}title") is None or not (root.find(f"{X}head/{X}title").text or "").strip():
                rep.error(f"{fname}: <title> fehlt oder leer")
            has_math = any(True for _ in root.iter(M + "math"))
            if has_math and "mathml" not in m["props"]:
                rep.error(f"{fname}: enthält MathML, aber properties='mathml' fehlt")
            if not has_math and "mathml" in m["props"]:
                rep.error(f"{fname}: properties='mathml' ohne MathML")
            check_nesting(root, fname, rep)
            for el in root.iter():
                for attr in ("href", "src"):
                    v = el.get(attr)
                    if v is None:
                        continue
                    u = urlparse(v)
                    if u.scheme in ("http", "https", "mailto"):
                        if attr == "src":
                            rep.error(f"{fname}: Remote-Ressource {v}")
                        continue
                    if u.scheme:
                        rep.warn(f"{fname}: ungewöhnliches Linkschema {v}")
                        continue
                    target = resolve(base, v) or fname
                    if target not in names:
                        rep.error(f"{fname}: Ziel existiert nicht: {v}")
                        continue
                    if attr == "src" and target not in hrefs:
                        rep.error(f"{fname}: Bild nicht im Manifest: {v}")
                    if "#" in v:
                        frag = unquote(v.split("#", 1)[1])
                        if target in ids_by_file and frag not in ids_by_file[target]:
                            rep.error(f"{fname}: Fragment #{frag} existiert nicht in {target}")
        else:
            head = root.find("ncx:head", NS)
            uidmeta = [x for x in head if x.get("name") == "dtb:uid"]
            if not uidmeta or ident is None or uidmeta[0].get("content") != (ident.text or "").strip():
                rep.error("toc.ncx: dtb:uid stimmt nicht mit dc:identifier überein")
            orders = []
            for np in root.iter("{%s}navPoint" % NS["ncx"]):
                orders.append(int(np.get("playOrder")))
                src = np.find("ncx:content", NS).get("src")
                target = resolve(base, src)
                if target not in names:
                    rep.error(f"toc.ncx: Ziel fehlt: {src}")
            if len(orders) != len(set(orders)):
                rep.error("toc.ncx: doppelte playOrder-Werte")

    cover = [m for m in manifest.values() if "cover-image" in m["props"]]
    if len(cover) > 1:
        rep.error("mehrere cover-image-Einträge")

    if not quiet:
        print(f"Geprüft: {path}")
        print(f"  Dateien: {len(names)}, Manifest: {len(manifest)}, Spine: {len(spine_ids)}, XML-Dokumente: {len(docs)}")
        for w in rep.warnings[:30]:
            print("  WARNUNG:", w)
        if len(rep.warnings) > 30:
            print(f"  … {len(rep.warnings) - 30} weitere Warnungen")
        for e in rep.errors[:60]:
            print("  FEHLER:", e)
        if len(rep.errors) > 60:
            print(f"  … {len(rep.errors) - 60} weitere Fehler")
        print("  ERGEBNIS:", "OK" if not rep.errors else f"{len(rep.errors)} Fehler")
    return rep


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    quiet = "--quiet" in sys.argv
    if not args:
        print(__doc__)
        return 2
    total = 0
    for p in args:
        total += len(validate(p, quiet).errors)
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
