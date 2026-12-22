# Passport OCR MRZ Scanner

Read passport details from a photo of the data page, fully in the browser.
The image never leaves the device.

## Features

- Upload, drag and drop, or capture with the phone camera
- Detects the MRZ (machine readable zone) and reads it with OCR in a Web Worker
- Parses TD3 passport MRZ and checks the check digits
- Fills an editable form: name, passport number, gender, nationality, DOB, expiry
- Shows the raw MRZ lines and copies the result as JSON

## How it works

1. The image is drawn to a canvas, converted to grayscale and trimmed of white borders.
2. The result is sent to a Web Worker (`public/mrz/mrz-worker.js`) that runs
   [mrz-detection](https://github.com/image-js/mrz-detection) on top of
   [image-js](https://github.com/image-js/image-js) to locate and OCR the MRZ.
3. The parsed fields are mapped to readable values (`src/lib/mrz`).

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
