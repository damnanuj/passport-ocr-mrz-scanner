# Passport OCR MRZ Scanner

Read passport details from a photo of the data page, fully in the browser.
The image never leaves the device.

## Features

- Upload, drag and drop, or capture with the phone camera
- Detects the passport page corners and suggests a crop; drag the corners to
  adjust, then the page is straightened (perspective corrected) before scanning
- Detects the MRZ (machine readable zone) and reads it with OCR in a Web Worker
- Repairs common OCR mistakes (O/0, I/1, dropped fillers, cut off lines)
  using the MRZ check digits
- Tries several image variants (contrast, upscale, sharpen) and keeps the best read
- Fills an editable form: name, passport number, gender, DOB, nationality and
  issuing country (full names), expiry and estimated issue date
- Marks each field as verified, to review or missing
- Shows the corrected MRZ, every attempt, and copies the result as JSON

## How it works

0. The page corners are found with Sobel edges and a Hough line transform
   (`src/lib/crop`). The chosen quad is warped to a flat rectangle. If the crop
   scan does not pass every check digit, the full photo is scanned too and the
   better result is kept.
1. The image is drawn to a canvas, converted to grayscale and trimmed of white borders.
2. The result is sent to a Web Worker (`public/mrz/mrz-worker.js`) that runs
   [mrz-detection](https://github.com/image-js/mrz-detection) on top of
   [image-js](https://github.com/image-js/image-js) to locate and OCR the MRZ.
3. The OCR lines are repaired: line 2 is anchored on its date block and check
   digits, letters and digits are swapped by position, and country codes are
   matched against the ISO list (`src/lib/mrz/normalize.ts`).
4. The lines are parsed with [mrz](https://github.com/cheminfo/mrz) and mapped
   to readable values (`src/lib/mrz/toPassportDetails.ts`).
5. If not every check digit passes, the scan is retried with other image
   variants and the best result is shown.

## Tech

Next.js (App Router), React, TypeScript, Tailwind CSS, Web Workers.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Tips for good scans

- Keep the passport flat and the whole MRZ in frame
- Avoid glare and shadows on the bottom two lines
- Higher resolution helps, crop to the data page if possible
