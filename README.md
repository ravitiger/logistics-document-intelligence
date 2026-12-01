# AsthraWorks Logistics Document Intelligence

Standalone, GitHub/Vercel-ready MVP for multi-document logistics intake, AI extraction and deterministic cross-document validation.

## V5 fixes

- Repaired explicit light and dark theme styling so dashboard, upload, forms, architecture, modals and problem/solution sections all switch palettes.
- Uses the original AsthraWorks symbol extracted from the approved main website source instead of the placeholder letter A.
- Moved the logistics problem statement and solution explanation from Overview to the Architecture page.

## Brand and positioning

The UI follows the AsthraWorks brand guide: Deep Space Navy `#050E25`, Electric Purple `#7138D8`, Signal Blue `#2588F5`, Aqua Cyan `#19D4E8`, Soft Steel `#91A9C8` and Cloud White `#F7F9FC`. Headings use Manrope and body copy uses Inter. The app defaults to dark mode while retaining the persistent light/dark toggle.

The overview includes a clear problem statement and solution summary for logistics teams: reduce manual re-entry from shipping documents, surface cross-document inconsistencies and missing paperwork, and support human review and structured export.

## What is included

- Refreshed high-contrast interface with a persistent light/dark theme toggle.
- Automatic browser retry for Groq HTTP 429 rate-limit responses, using the retry delay returned by the API.
- Reduced extraction output-token ceiling to 650 to help limit output-token consumption.

- Multi-file upload for BOL, POD, PO, Packing List and Commercial Invoice.
- AI extraction through a Vercel serverless endpoint and Groq.
- Text-based PDF extraction in the browser using PDF.js.
- Image extraction for PNG/JPG/WEBP using a Groq vision model.
- Rule-based cross-document checks for PO/reference, shipper, consignee, delivery address, container/trailer, quantity, weight and missing POD.
- Shipment dashboard, history, exception review, mark-reviewed workflow and JSON export.
- In-app Architecture page showing the processing flow, technology stack, current browser storage and future production data architecture.
- Overview page explains the logistics document problem, the AsthraWorks solution and intended operational outcomes.
- Four synthetic sample scenarios with PDF documents.
- No login, paid database or cloud document archive required for this demo.

## Architecture and data storage

**Demo storage:** IndexedDB in the visitor's browser stores shipment metadata, extracted values and original file blobs. This is local to that browser/device. It is not a shared database, does not sync between users, and can be cleared by browser storage cleanup. Do not use it as a production record system.

**AI processing:** Document text or image data is sent from the browser to `/api/extract-document`. The Vercel function calls Groq using the server-side `GROQ_API_KEY`. The key is never sent to the browser. This MVP does not intentionally persist uploaded document contents on Vercel or in Groq application storage.

**Production evolution:** Replace the IndexedDB adapter with Supabase PostgreSQL for shipment/extraction/validation records and a private Supabase Storage bucket for original documents. Add authentication, tenant isolation, retention rules, audit events and signed URLs before handling real customer data.

## Supported file handling

- Text-based PDFs: PDF.js extracts selectable text from up to the first 8 pages.
- PNG, JPG/JPEG and WEBP: sent as image input to the configured Groq vision model.
- Scanned/image-only PDFs: not automatically OCR'd in this MVP. Export pages to JPG/PNG and upload those images, or add a PDF page-render/OCR pipeline in a later iteration.
- Maximum file size: 5 MB per file in the browser UI. Image request payload has an additional server-side size guard.
- The AI output is a suggestion, not an authoritative record. A human must verify extracted values against the original documents.

## Local development

Prerequisites: Node.js 20+, a Vercel account, a Groq API key, and Vercel CLI.

```bash
npm install
npm install --global vercel
vercel link
vercel env add GROQ_API_KEY development
vercel dev
```

Set `GROQ_API_KEY` in the Vercel project environment variables (Development, Preview and Production as required). Optional:
- `GROQ_VISION_MODEL` — defaults to `qwen/qwen3.8-27b`.

Do not place API keys in `index.html`, commit them to GitHub, or paste them into source files.

## Deploy to GitHub + Vercel

1. Create a **new, separate** GitHub repository, e.g. `asthraworks-logistics-document-intelligence`.
2. Upload/push the contents of this folder to the new repository's `main` branch.
3. In Vercel, choose **Add New → Project**, import the new repository, and keep the project root at `/`.
4. Add `GROQ_API_KEY` to the Vercel project's Environment Variables. Add it to Preview and Production (and Development if needed).
5. Optional: set `GROQ_VISION_MODEL=qwen/qwen3.8-27b`.
6. Deploy. Test the production deployment using the sample scenarios and an image document.
7. Keep this Vercel project and domain separate from Invoice Intelligence and the main AsthraWorks website.

No database or storage credentials are needed for this demo deployment.

## Sample scenarios

Use **New Shipment → Load sample scenario**. Choose a scenario number:

1. **Clean shipment:** PO/BOL/POD quantities align (500).
2. **Short delivery:** PO/BOL quantity 500, POD quantity 480.
3. **Reference mismatch:** expected/PO reference is PO-70013 while the other documents reference PO-70031.
4. **Missing POD:** PO and BOL are present, no POD.

The included documents are synthetic and clearly marked DEMO DATA. They are not real shipping records.

## Validation logic

The browser rule engine compares values returned by the extraction API. It does not rely on an AI-generated judgement for discrepancy status. It currently checks:
- PO number/reference mismatches across document types and against an optional expected reference.
- Shipper, consignee, delivery address and container/trailer mismatches.
- Quantity mismatch where numeric values are available.
- Weight mismatch above a 2% tolerance.
- Missing POD when both PO and BOL are present.

Different documents may legitimately contain different references or quantity/weight representations. Review the source documents before acting on an exception. Extend rules by document type and business policy before production use.

## Security and privacy

- This is an unauthenticated public demo. Anyone with the URL can access the interface and invoke the extraction endpoint if they can reach it.
- Do not upload confidential, personal, regulated, customer or commercially sensitive documents.
- The Groq API key is server-side. Apply provider rate limits/usage controls and monitor API usage.
- Add authentication, request throttling, file scanning, stricter quotas, CORS/origin controls and tenant-level authorization before production.
- IndexedDB data is stored in the visitor's browser; clearing site data may permanently delete it.
- The sample documents are synthetic.

## Project structure

```text
.
├── api/
│   └── extract-document.js
├── samples/
│   ├── 01-clean-shipment/
│   ├── 02-short-delivery/
│   ├── 03-reference-mismatch/
│   └── 04-missing-pod/
├── index.html
├── package.json
├── vercel.json
└── README.md
```

## Groq rate limits

The API now returns retry timing for HTTP 429 responses and the browser retries a document request up to three times with a short buffer. The output-token ceiling has been reduced to 650. Groq's organization-level output-tokens-per-minute quota still applies; if many documents are processed quickly, users may need to wait for the quota window to reset. Upgrading the Groq tier is optional, not required for the demo.

## Current MVP limitations

- No shared database or cloud document archive.
- No login or multi-tenant separation.
- Scanned PDFs require page images; automatic scanned-PDF rendering/OCR is not included.
- Text extraction is capped at 8 PDF pages.
- No production-grade audit trail, document retention policy, retry queue or batch concurrency.
- Validation rules are starter rules and should be tuned to actual customer workflows.

## References

- [Groq Vision documentation](https://console.groq.com/docs/vision)
- [Groq supported models](https://console.groq.com/docs/models)
- [Vercel Functions documentation](https://vercel.com/docs/functions)
