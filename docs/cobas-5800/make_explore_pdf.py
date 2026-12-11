"""Build an interactive PDF of the "Explore the cobas 5800 system" hotspot banner.

Interactivity uses only internal page links, so it works in Acrobat, Preview,
Chrome and mobile viewers: page 1 is the overview, and each hotspot jumps to a
page that shows the same picture with that hotspot's detail card open.

Source image and hotspot texts come from
https://diagnostics.roche.com/global/en/products/instruments/cobas-5800-ins-6638.html
(image: https://roche.scene7.com/is/image/RocheDiaProd/5800_Hotspot_Banner?scl=1&fmt=png-alpha)

Usage: python3 make_explore_pdf.py   ->  cobas-5800-explore.pdf
"""
import io
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen import canvas

HERE = Path(__file__).parent
SRC = HERE / "5800_Hotspot_Banner.png"
OUT = HERE / "cobas-5800-explore.pdf"

W, H = 1280, 720                       # 16:9 page, points
BLUE, INK, GREY, PANEL = HexColor("#0b41cd"), HexColor("#1a1a1a"), HexColor("#5f6368"), HexColor("#f5f5f5")
ORIG_W, ORIG_H = 927, 402              # coordinate space of the page's hotspot data
MARK = (14, 13)                        # marker centre relative to the page's data-left/top

# (data-left, data-top, text) exactly as published on the product page
HOTSPOTS = [
    (356, 229, "Reagent cassette drawers: each drawer holds up to 3 reagent cassettes and is equipped with an RFID antenna so that the user can check the validity of the reagent cassettes before they are transported inside the system. Reagent cassettes can be loaded and unloaded continuously using these two drawers."),
    (408, 238, "Bulk reagent drawer: the bulk reagent drawer is loaded with dispensable reagents: wash reagent (1 x 4L), diluent (1 x 1L), and lysis reagent (2x 1L)."),
    (429, 182, "Amplification plate drawer: this drawer contains 2 positions for amplification plate cassettes (4 plates each) and 2 output positions (2 plates each) where the sealed amplification plates are placed by the instrument after the process."),
    (474, 182, "Control mini rack drawer: the control mini racks contain the control material needed for carrying out IVD tests on the system. They are used as controls to monitor the functionality of reagent cassettes. Up to 16 control mini racks can be loaded into the control mini rack drawer."),
    (524, 181, "Sample loading area: samples can be loaded (and unloaded) continuously, without interrupting operation, using one of the three following sample carriers: 16-position tube carriers 5-position rack carriers Collection medium container carriers."),
    (465, 274, "Solid waste drawer: this drawer contains a compartment for 1 solid waste bag with capacity for at least 20 runs or 480 samples. The instrument discards; processing plates, liquid waste plates, eluate tips and processing tips automatically after usage into the solid waste compartment."),
    (409, 313, "Liquid waste drawer: this drawer contains 2 x 5L bottles for liquid waste. The liquid waste handling is fully automated. Hazardous waste can be separated from non-hazardous waste."),
    (540, 330, "Processing plate, liquid waste plate, eluate tip tray and processing tip tray drawers"),
]

# picture placement on the page
IMG_X, IMG_W = 40, W - 80
IMG_H = IMG_W * ORIG_H / ORIG_W
IMG_Y = 40                              # bottom edge (PDF origin is bottom-left)
R = 15                                  # hotspot radius


def split(text):
    head, sep, body = text.partition(": ")
    return (head, body[:1].upper() + body[1:]) if sep else (text, "")


def spot_xy(left, top):
    return (IMG_X + (left + MARK[0]) / ORIG_W * IMG_W,
            IMG_Y + IMG_H - (top + MARK[1]) / ORIG_H * IMG_H)


def jpeg(img, quality=88):
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "JPEG", quality=quality)
    buf.seek(0)
    return ImageReader(buf)


def magnifier(c, x, y, s=1.0):
    c.setStrokeColor(white); c.setLineWidth(1.6 * s); c.setLineCap(1)
    c.circle(x - 1.5 * s, y + 1.5 * s, 5 * s, stroke=1, fill=0)
    c.line(x + 2.2 * s, y - 2.2 * s, x + 6 * s, y - 6 * s)
    c.setLineWidth(1.2 * s)
    c.line(x - 3.7 * s, y + 1.5 * s, x + 0.7 * s, y + 1.5 * s)
    c.line(x - 1.5 * s, y - 0.7 * s, x - 1.5 * s, y + 3.7 * s)


def link(c, dest, x0, y0, x1, y1):
    c.linkRect("", dest, (x0, y0, x1, y1), relative=0, thickness=0)


def base_page(c, banner, active=None):
    c.setFillColor(white); c.rect(0, 0, W, H, stroke=0, fill=1)
    c.setFillColor(INK); c.setFont("Helvetica", 30)
    c.drawString(IMG_X, H - 66, "Explore the cobas® 5800 system")
    c.setFillColor(PANEL); c.rect(IMG_X, IMG_Y, IMG_W, IMG_H, stroke=0, fill=1)
    c.drawImage(banner, IMG_X, IMG_Y, IMG_W, IMG_H)
    for i, (l, t, _) in enumerate(HOTSPOTS):
        x, y = spot_xy(l, t)
        if i == active:
            c.setFillColor(white); c.circle(x, y, R + 5, stroke=0, fill=1)
            c.setStrokeColor(BLUE); c.setLineWidth(2); c.circle(x, y, R + 5, stroke=1, fill=0)
        c.setFillColor(BLUE); c.circle(x, y, R, stroke=0, fill=1)
        magnifier(c, x, y)
        # clicking the open hotspot closes it, like the web page
        link(c, "overview" if i == active else f"spot{i}", x - R - 3, y - R - 3, x + R + 3, y + R + 3)


def detail(c, src, i):
    left, top, text = HOTSPOTS[i]
    title, body = split(text)
    x, y = spot_xy(left, top)

    # zoomed view of the part, left of the instrument
    zs, zx, zy = 300, IMG_X + 50, IMG_Y + (IMG_H - 300) / 2 - 10
    k = src.width / ORIG_W
    cx, cy, half = (left + MARK[0]) * k, (top + MARK[1]) * k, 210
    crop = src.crop((int(cx - half), int(cy - half), int(cx + half), int(cy + half)))
    c.setFillColor(white); c.roundRect(zx - 8, zy - 8, zs + 16, zs + 16, 14, stroke=0, fill=1)
    p = c.beginPath(); p.roundRect(zx, zy, zs, zs, 10)
    c.saveState(); c.clipPath(p, stroke=0, fill=0); c.drawImage(jpeg(crop), zx, zy, zs, zs); c.restoreState()
    c.setStrokeColor(BLUE); c.setLineWidth(1.2); c.setDash(3, 3)
    c.line(zx + zs + 8, zy + zs / 2, x - R - 6, y); c.setDash()

    # text card, right of the instrument
    cw, pad = 330, 24
    cxr = W - IMG_X - 40 - cw
    lines = simpleSplit(body, "Helvetica", 14, cw - 2 * pad) if body else []
    tlines = simpleSplit(title, "Helvetica-Bold", 19, cw - 2 * pad - 26)
    ch = pad * 2 + len(tlines) * 25 + (14 if lines else 0) + len(lines) * 20 + 34
    cyb = IMG_Y + (IMG_H - ch) / 2
    c.setFillColor(HexColor("#d9dde3")); c.roundRect(cxr + 2, cyb - 3, cw, ch, 12, stroke=0, fill=1)
    c.setFillColor(white); c.roundRect(cxr, cyb, cw, ch, 12, stroke=0, fill=1)
    c.setFillColor(BLUE); c.rect(cxr, cyb + 12, 4, ch - 24, stroke=0, fill=1)
    ty = cyb + ch - pad - 16
    c.setFillColor(INK); c.setFont("Helvetica-Bold", 19)
    for ln in tlines:
        c.drawString(cxr + pad, ty, ln); ty -= 25
    ty -= 8
    c.setFillColor(HexColor("#3c4043")); c.setFont("Helvetica", 14)
    for ln in lines:
        c.drawString(cxr + pad, ty, ln); ty -= 20

    # close
    bx, by = cxr + cw - 26, cyb + ch - 26
    c.setStrokeColor(GREY); c.setLineWidth(1.6)
    c.line(bx - 6, by - 6, bx + 6, by + 6); c.line(bx - 6, by + 6, bx + 6, by - 6)
    link(c, "overview", bx - 14, by - 14, bx + 14, by + 14)

    # previous / counter / next
    n = len(HOTSPOTS); fy = cyb + pad - 4
    c.setFillColor(GREY); c.setFont("Helvetica", 12)
    c.drawCentredString(cxr + cw / 2, fy, f"{i + 1} / {n}")
    c.setFillColor(BLUE); c.setFont("Helvetica-Bold", 12)
    c.drawString(cxr + pad, fy, "<  Previous"); c.drawRightString(cxr + cw - pad, fy, "Next  >")
    link(c, f"spot{(i - 1) % n}", cxr + pad - 6, fy - 10, cxr + pad + 80, fy + 18)
    link(c, f"spot{(i + 1) % n}", cxr + cw - pad - 60, fy - 10, cxr + cw - pad + 6, fy + 18)


def main():
    src = Image.open(SRC).convert("RGBA")
    flat = Image.new("RGBA", src.size, (245, 245, 245, 255)); flat.alpha_composite(src)
    banner = jpeg(flat, 90)

    c = canvas.Canvas(str(OUT), pagesize=(W, H))
    c.setTitle("Explore the cobas 5800 system"); c.setSubject("Interactive hotspot overview")

    c.bookmarkPage("overview", fit="Fit")
    base_page(c, banner)
    c.setFillColor(GREY); c.setFont("Helvetica", 13)
    c.drawRightString(W - IMG_X, H - 62, "Select a hotspot to see what each part does")
    c.showPage()

    for i in range(len(HOTSPOTS)):
        c.bookmarkPage(f"spot{i}", fit="Fit")
        base_page(c, banner, active=i)
        detail(c, flat, i)
        c.showPage()
    c.save()
    print("wrote", OUT, OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
