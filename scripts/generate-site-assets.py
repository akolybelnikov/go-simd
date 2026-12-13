"""Generate SIMD Lab's deterministic static icons and social preview image."""

import argparse
from pathlib import Path
import struct
import zlib


FONT = {
    "A": ("01110", "10001", "10001", "11111", "10001", "10001", "10001"),
    "B": ("11110", "10001", "10001", "11110", "10001", "10001", "11110"),
    "C": ("01111", "10000", "10000", "10000", "10000", "10000", "01111"),
    "D": ("11110", "10001", "10001", "10001", "10001", "10001", "11110"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "F": ("11111", "10000", "10000", "11110", "10000", "10000", "10000"),
    "G": ("01111", "10000", "10000", "10111", "10001", "10001", "01111"),
    "H": ("10001", "10001", "10001", "11111", "10001", "10001", "10001"),
    "I": ("11111", "00100", "00100", "00100", "00100", "00100", "11111"),
    "J": ("00111", "00010", "00010", "00010", "10010", "10010", "01100"),
    "K": ("10001", "10010", "10100", "11000", "10100", "10010", "10001"),
    "L": ("10000", "10000", "10000", "10000", "10000", "10000", "11111"),
    "M": ("10001", "11011", "10101", "10101", "10001", "10001", "10001"),
    "N": ("10001", "11001", "10101", "10011", "10001", "10001", "10001"),
    "O": ("01110", "10001", "10001", "10001", "10001", "10001", "01110"),
    "P": ("11110", "10001", "10001", "11110", "10000", "10000", "10000"),
    "Q": ("01110", "10001", "10001", "10001", "10101", "10010", "01101"),
    "R": ("11110", "10001", "10001", "11110", "10100", "10010", "10001"),
    "S": ("01111", "10000", "10000", "01110", "00001", "00001", "11110"),
    "T": ("11111", "00100", "00100", "00100", "00100", "00100", "00100"),
    "U": ("10001", "10001", "10001", "10001", "10001", "10001", "01110"),
    "V": ("10001", "10001", "10001", "10001", "10001", "01010", "00100"),
    "W": ("10001", "10001", "10001", "10101", "10101", "10101", "01010"),
    "X": ("10001", "10001", "01010", "00100", "01010", "10001", "10001"),
    "Y": ("10001", "10001", "01010", "00100", "00100", "00100", "00100"),
    "Z": ("11111", "00001", "00010", "00100", "01000", "10000", "11111"),
    ".": ("00000", "00000", "00000", "00000", "00000", "00110", "00110"),
    "+": ("00000", "00100", "00100", "11111", "00100", "00100", "00000"),
    " ": ("00000",) * 7,
}


class Canvas:
    def __init__(self, width: int, height: int, color: tuple[int, int, int]):
        self.width = width
        self.height = height
        self.pixels = bytearray(color * (width * height))

    def rect(self, x: int, y: int, width: int, height: int, color: tuple[int, int, int]):
        left, top = max(x, 0), max(y, 0)
        right, bottom = min(x + width, self.width), min(y + height, self.height)
        row = bytes(color) * max(right - left, 0)
        for current_y in range(top, bottom):
            start = (current_y * self.width + left) * 3
            self.pixels[start:start + len(row)] = row

    def ring(self, cx: int, cy: int, radius: int, color: tuple[int, int, int], thickness: int = 2):
        outer, inner = radius * radius, max(radius - thickness, 0) ** 2
        for y in range(max(cy - radius, 0), min(cy + radius + 1, self.height)):
            for x in range(max(cx - radius, 0), min(cx + radius + 1, self.width)):
                distance = (x - cx) ** 2 + (y - cy) ** 2
                if inner <= distance <= outer:
                    self.rect(x, y, 1, 1, color)

    def text(self, value: str, x: int, y: int, scale: int, color: tuple[int, int, int]):
        cursor = x
        for character in value:
            glyph = FONT[character]
            for row, bits in enumerate(glyph):
                for column, bit in enumerate(bits):
                    if bit == "1":
                        self.rect(cursor + column * scale, y + row * scale, scale, scale, color)
            cursor += 6 * scale


def png_bytes(canvas: Canvas) -> bytes:
    rows = bytearray()
    stride = canvas.width * 3
    for y in range(canvas.height):
        rows.append(0)
        start = y * stride
        rows.extend(canvas.pixels[start:start + stride])

    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", canvas.width, canvas.height, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


def icon(size: int) -> Canvas:
    canvas = Canvas(size, size, (13, 30, 42))
    margin = max(size // 8, 3)
    canvas.rect(margin, margin, size - 2 * margin, size - 2 * margin, (20, 52, 67))
    bar_width = max(size // 9, 3)
    gap = max(size // 15, 2)
    heights = (size * 0.34, size * 0.54, size * 0.70, size * 0.46)
    colors = ((79, 205, 190), (68, 190, 211), (83, 169, 239), (128, 154, 246))
    total = 4 * bar_width + 3 * gap
    start = (size - total) // 2
    for index, (height, color) in enumerate(zip(heights, colors)):
        bar_height = int(size * height)
        canvas.rect(start + index * (bar_width + gap), (size - bar_height) // 2, bar_width, bar_height, color)
    return canvas


def social_card() -> Canvas:
    width, height = 1200, 630
    canvas = Canvas(width, height, (10, 23, 33))
    for y in range(height):
        amount = y / (height - 1)
        color = (int(10 + 5 * amount), int(23 + 20 * amount), int(33 + 26 * amount))
        canvas.rect(0, y, width, 1, color)
    for radius in (145, 210, 275, 340):
        canvas.ring(1030, 315, radius, (24, 55, 69), 3)
    canvas.rect(0, 0, 14, height, (66, 207, 190))
    canvas.text("SIMD LAB", 88, 170, 13, (240, 248, 250))
    canvas.rect(90, 286, 96, 7, (71, 207, 190))
    canvas.text("MEASURE. COMPARE. LEARN.", 90, 340, 5, (176, 202, 211))
    canvas.text("GO SIMD PERFORMANCE EXPLORER", 90, 404, 3, (122, 160, 176))

    heights = (102, 156, 210, 132)
    colors = ((79, 205, 190), (68, 190, 211), (83, 169, 239), (128, 154, 246))
    bar_width, gap = 38, 20
    start_x, baseline = 890, 430
    for index, (bar_height, color) in enumerate(zip(heights, colors)):
        canvas.rect(start_x + index * (bar_width + gap), baseline - bar_height, bar_width, bar_height, color)
    canvas.rect(870, baseline, 220, 3, (83, 123, 142))
    canvas.text("SCALAR + SIMD", 870, 465, 2, (176, 202, 211))
    return canvas


def write_assets(output: Path):
    output.mkdir(parents=True, exist_ok=True)
    (output / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect width="64" height="64" rx="13" fill="#0d1e2a"/>'
        '<rect x="13" y="23" width="7" height="21" rx="2" fill="#4fcdbE"/>'
        '<rect x="24" y="17" width="7" height="33" rx="2" fill="#44bed3"/>'
        '<rect x="35" y="12" width="7" height="43" rx="2" fill="#53a9ef"/>'
        '<rect x="46" y="20" width="7" height="27" rx="2" fill="#809af6"/>'
        '</svg>',
        encoding="utf-8",
    )
    icon_png = png_bytes(icon(180))
    (output / "apple-touch-icon.png").write_bytes(icon_png)
    small_icon = png_bytes(icon(32))
    (output / "favicon-32.png").write_bytes(small_icon)
    ico_header = struct.pack("<HHH", 0, 1, 1)
    ico_entry = struct.pack("<BBBBHHII", 32, 32, 0, 0, 1, 32, len(small_icon), 22)
    (output / "favicon.ico").write_bytes(ico_header + ico_entry + small_icon)
    (output / "social-card.png").write_bytes(png_bytes(social_card()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("dist/site/assets"))
    write_assets(parser.parse_args().output.resolve())
