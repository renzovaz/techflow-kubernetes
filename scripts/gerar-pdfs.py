#!/usr/bin/env python3
"""Converte os documentos de apoio (docs/*.md) em PDF.

Uso:  python3 scripts/gerar-pdfs.py [caminho-do-chrome]
Requer: pacote Python "markdown" e um Chrome/Chromium para imprimir em PDF.
"""
import html
import pathlib
import re
import subprocess
import sys
import tempfile

import markdown

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
OUT = DOCS / "pdf"
CHROME = sys.argv[1] if len(sys.argv) > 1 else "chromium"

FILES = [
    "ENTREGA.md",
    "02-ROTEIRO.md",
    "03-GLOSSARIO.md",
    "04-GUIA-DEMONSTRACAO.md",
    "05-YAML-EXPLICADO.md",
    "06-PERGUNTAS.md",
    "07-DEMO-PASSO-A-PASSO.md",
]

CSS = """
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", "DejaVu Sans", Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #142033; margin: 0; }
.doc-head { border-bottom: 3px solid #2251d1; padding-bottom: 6px; margin-bottom: 14px; display: flex; justify-content: space-between; font-size: 8.5pt; color: #4a566c; }
h1 { font-size: 20pt; color: #0f1d33; margin: 0 0 10px; line-height: 1.2; }
h2 { font-size: 14pt; color: #2251d1; margin: 18px 0 8px; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 14px 0 6px; break-after: avoid; }
p { margin: 6px 0; }
blockquote { margin: 8px 0; padding: 8px 12px; background: #eef2fb; border-left: 4px solid #2251d1; border-radius: 4px; break-inside: avoid; }
blockquote p { margin: 4px 0; }
code { font-family: "Cascadia Code", "DejaVu Sans Mono", Consolas, monospace; font-size: 9pt; background: #eef1f6; padding: 1px 4px; border-radius: 3px; }
pre { background: #0d1626; color: #d7e2f5; padding: 10px 12px; border-radius: 6px; font-size: 8.6pt; line-height: 1.45; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: none; color: inherit; padding: 0; font-size: inherit; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 9.3pt; break-inside: auto; }
th { background: #e4ebfb; text-align: left; padding: 5px 7px; border: 1px solid #c9d4e8; }
td { padding: 5px 7px; border: 1px solid #d6deea; vertical-align: top; }
tr { break-inside: avoid; }
ul, ol { padding-left: 20px; margin: 6px 0; }
li { margin: 2px 0; }
hr { border: none; border-top: 1px solid #d6deea; margin: 16px 0; }
a { color: #2251d1; text-decoration: none; }
.check { font-family: "DejaVu Sans", sans-serif; }
"""


def convert(md_path: pathlib.Path) -> str:
    text = md_path.read_text(encoding="utf-8")
    # Caixas de seleção "- [ ]" viram um quadrado para impressão
    text = re.sub(r"^(\s*)- \[ \] ", r"\1- ☐ ", text, flags=re.M)
    # O Python-Markdown exige linha em branco antes de uma lista; o GitHub não.
    lines, fixed, in_code = text.split("\n"), [], False
    for line in lines:
        if line.lstrip().startswith("```"):
            in_code = not in_code
        is_item = re.match(r"^\s*([-*]|\d+\.) ", line) is not None
        prev = fixed[-1] if fixed else ""
        prev_is_item = re.match(r"^\s*([-*]|\d+\.) ", prev) is not None
        if not in_code and is_item and prev.strip() and not prev_is_item and not prev.startswith((">", "|")):
            fixed.append("")
        fixed.append(line)
    text = "\n".join(fixed)
    body = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])
    # Remove cabeçalhos de tabela vazios (tabelas "| | |" usadas como ficha)
    body = re.sub(r"<thead>\s*<tr>(\s*<th[^>]*>\s*</th>)+\s*</tr>\s*</thead>", "", body)
    title = re.search(r"^# (.+)$", text, flags=re.M)
    title = title.group(1) if title else md_path.stem
    return f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>{html.escape(title)}</title><style>{CSS}</style></head><body>
<div class="doc-head"><span>Kubernetes: Fundamentos de Orquestração de Contêineres · TechFlow Solutions (empresa fictícia)</span><span>Disciplina de Integração</span></div>
{body}</body></html>"""


def main() -> None:
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name in FILES:
            src = DOCS / name
            html_file = pathlib.Path(tmp) / (src.stem + ".html")
            html_file.write_text(convert(src), encoding="utf-8")
            pdf = OUT / (("00-" if src.stem == "ENTREGA" else "") + src.stem + ".pdf")
            subprocess.run([
                CHROME, "--headless=new", "--no-sandbox", "--disable-gpu",
                "--no-pdf-header-footer", f"--print-to-pdf={pdf}", html_file.as_uri(),
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            print(f"gerado: {pdf.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
