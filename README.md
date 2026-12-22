# Passport MRZ Scanner

Read passport details from a photo of the data page. Everything runs in the
browser, so the image is never uploaded anywhere.

**Live demo:** https://passport-ocr-mrz-scanner-damnanuj.vercel.app

![Result](docs/screenshots/4-result.png)

## What it does

- Finds the passport page in the photo and lets you adjust the crop
- Locates the MRZ (the two lines of `<<<` text at the bottom) and reads it with OCR
- Fixes common OCR mistakes using the MRZ check digits
- Shows the details in an editable form, with the status of each field
- Copies or downloads the result as JSON

## How to use

### 1. Upload

Drop a photo of the passport data page, choose a file, or take one with the
phone camera.

![Upload](docs/screenshots/1-upload.png)

### 2. Align

The page corners are detected automatically. Drag the gold corners if the frame
is off, or switch to the full image. The page is then straightened before
reading.

![Align](docs/screenshots/2-crop.png)

### 3. Read MRZ

The MRZ is found and read on the device. The log shows each step as it runs.
If a pass does not get every check digit right, it tries again with a cleaner
version of the image.

![Read MRZ](docs/screenshots/3-scanning.png)

### 4. Verify

The details are filled in and marked:

- **Check digit**: confirmed by the MRZ check digit (passport number, dates)
- **ISO code**: a valid country code
- **Read**: read from the MRZ, no check digit for it (names, sex)
- **Derived**: not in the MRZ, worked out from other fields (date of issue)
- **Review / Missing**: needs a look, or could not be read

Hover a field to see its characters in the MRZ. Every field can be edited.

![MRZ](docs/screenshots/5-mrz.png)

## How it works

1. **Crop**: Sobel edges and a Hough line transform find the page edges
   (`src/lib/crop`). The page is warped to a flat rectangle.
2. **Detect and OCR**: a Web Worker (`public/mrz/mrz-worker.js`) runs
   [mrz-detection](https://github.com/image-js/mrz-detection) on
   [image-js](https://github.com/image-js/image-js) to find the MRZ and read
   each character.
3. **Repair**: the raw lines are cleaned up. Letters and digits that look alike
   (O/0, I/1, S/5) are swapped by position, and country codes are matched
   against the ISO list (`src/lib/mrz/normalize.ts`).
4. **Parse**: the lines are parsed with [mrz](https://github.com/cheminfo/mrz)
   and turned into readable values (`src/lib/mrz/toPassportDetails.ts`).
5. **Retry**: if a check digit fails, the scan runs again with more contrast,
   upscaling and sharpening, and on each half of the MRZ. The best read is kept.

## Tech

Next.js, React, TypeScript, Tailwind CSS, Web Workers.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Tips for a good scan

- Lay the passport flat in good light
- Keep both MRZ lines fully in the photo
- Avoid glare on the bottom of the page

## Note

The passport image in the screenshots was taken from the internet and is used
only to show how the app works.

## Author

Built by [Anuj Kumar](https://github.com/damnanuj) ·
[Portfolio](https://www.damnanuj.com)
