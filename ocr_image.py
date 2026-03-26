"""
ocr_image.py
------------
Extracts text from an image using Tesseract OCR.
Called by pages/api/ocr.js via python-shell.

Requirements:
  pip install pytesseract pillow
  + Tesseract binary installed (included in Dockerfile.backend)

Usage:
  python ocr_image.py <image_path>
"""

import sys
import os
from PIL import Image
import pytesseract


def extract_text(image_path: str) -> str:
    if not os.path.exists(image_path):
        print(f"Image not found: {image_path}", file=sys.stderr)
        sys.exit(1)

    img = Image.open(image_path)

    # Improve OCR accuracy: convert to grayscale
    img = img.convert("L")

    # Run Tesseract
    text = pytesseract.image_to_string(img, lang="eng")
    return text.strip()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python ocr_image.py <image_path>", file=sys.stderr)
        sys.exit(1)

    result = extract_text(sys.argv[1])

    if not result:
        print("No text detected in image.", file=sys.stderr)
        sys.exit(1)

    print(result)
