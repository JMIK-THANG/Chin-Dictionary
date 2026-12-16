"""Render one printed page for the local review panel."""
from pathlib import Path
import sys
import pymupdf
letter, number = sys.argv[1:]
assert len(letter)==1 and letter in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
base=Path(__file__).resolve().parent
with pymupdf.open(next((base/'pdf').glob('??-'+letter+letter.lower()+'_final.pdf'))) as doc:
    page=doc[int(number)]
    pix=page.get_pixmap(matrix=pymupdf.Matrix(3,3),clip=pymupdf.Rect(93,100,500,750))
    sys.stdout.buffer.write(pix.tobytes('png'))
