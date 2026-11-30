#!/usr/bin/env python3
"""Vytvoří zasady-ochrany-osobnich-udaju.pdf z textu v ochrana-osobnich-udaju.html.
Použití: pip install reportlab beautifulsoup4 && python3 tools/pdf.py"""
import os, re
from bs4 import BeautifulSoup, NavigableString
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle, ListFlowable, ListItem

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = "/usr/share/fonts/truetype/dejavu/"
pdfmetrics.registerFont(TTFont("F", FD + "DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("F-B", FD + "DejaVuSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("F-I", FD + "DejaVuSans-Oblique.ttf"))
pdfmetrics.registerFontFamily("F", normal="F", bold="F-B", italic="F-I", boldItalic="F-B")

INK, BLUE, SOFT = colors.HexColor("#0B0B0D"), colors.HexColor("#2458E6"), colors.HexColor("#55555C")
body = ParagraphStyle("b", fontName="F", fontSize=9.5, leading=14, textColor=INK, spaceAfter=6)
h1 = ParagraphStyle("h1", parent=body, fontName="F-B", fontSize=21, leading=25, spaceAfter=4)
h2 = ParagraphStyle("h2", parent=body, fontName="F-B", fontSize=12.5, leading=16, spaceBefore=12, spaceAfter=5)
meta = ParagraphStyle("m", parent=body, fontSize=8.5, textColor=SOFT, spaceAfter=10)
cell = ParagraphStyle("c", parent=body, fontSize=8, leading=11, spaceAfter=0)
cellh = ParagraphStyle("ch", parent=cell, fontName="F-B")

def inline(node):
    out = ""
    for c in node.children:
        if isinstance(c, NavigableString):
            out += str(c).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        elif c.name in ("b", "strong"): out += "<b>" + inline(c) + "</b>"
        elif c.name == "br": out += "<br/>"
        elif c.name == "a":
            href = c.get("href", "")
            if href.startswith("mailto:") or href.startswith("http"):
                out += f'<a href="{href}" color="#2458E6">{inline(c)}</a>'
            else:
                out += inline(c)
        else: out += inline(c)
    return re.sub(r"\s+", " ", out).replace("<br/> ", "<br/>")

soup = BeautifulSoup(open(os.path.join(ROOT, "ochrana-osobnich-udaju.html"), encoding="utf8"), "html.parser")
story = []
W = A4[0] - 40 * mm
for el in soup.select("main.legal > *"):
    cls = el.get("class") or []
    if el.name == "a": continue
    if el.name == "h1": story.append(Paragraph(inline(el), h1))
    elif "legal-meta" in cls: story.append(Paragraph(inline(el), meta))
    elif el.name == "h2": story.append(Paragraph(inline(el), h2))
    elif el.name == "p": story.append(Paragraph(inline(el), body))
    elif el.name == "ul":
        story.append(ListFlowable([ListItem(Paragraph(inline(li), body), leftIndent=12) for li in el.find_all("li", recursive=False)], bulletType="bullet", start="•", bulletFontName="F", leftIndent=12))
        story.append(Spacer(1, 4))
    elif el.name == "table":
        heads = [Paragraph(inline(th), cellh) for th in el.select("thead th")]
        rows = [[Paragraph(inline(td), cell) for td in tr.find_all("td")] for tr in el.select("tbody tr")]
        n = len(heads); cw = [W * 0.17, W * 0.22, W * 0.39, W * 0.22] if n == 4 else [W / n] * n
        t = Table([heads] + rows, colWidths=cw, repeatRows=1)
        t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#C9C6BE")), ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E9E6DF")),
                               ("VALIGN", (0, 0), (-1, -1), "TOP"), ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
        story += [t, Spacer(1, 8)]

def page(c, d):
    c.saveState(); c.setFont("F", 7.5); c.setFillColor(SOFT)
    c.drawString(20 * mm, 11 * mm, "WebifyCz · David Mráz · webifycz.eu")
    c.drawRightString(A4[0] - 20 * mm, 11 * mm, f"Strana {d.page}")
    c.setStrokeColor(BLUE); c.setLineWidth(2.5); c.line(20 * mm, A4[1] - 12 * mm, 38 * mm, A4[1] - 12 * mm); c.restoreState()

out = os.path.join(ROOT, "zasady-ochrany-osobnich-udaju.pdf")
doc = BaseDocTemplate(out, pagesize=A4, title="Zásady ochrany osobních údajů – WebifyCz", author="David Mráz", leftMargin=20*mm, rightMargin=20*mm, topMargin=20*mm, bottomMargin=20*mm)
doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(20*mm, 18*mm, W, A4[1] - 38*mm, id="f")], onPage=page)])
doc.build(story)
print("OK", out)
