export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: "GROQ_API_KEY is not configured in Vercel." });
  try {
    const { documentType, fileName, text, image } = req.body || {};
    if (!documentType || (!text && !image)) return res.status(400).json({ error: "Document type and document content are required." });
    if (typeof text === "string" && text.length > 85000) return res.status(413).json({ error: "Extracted PDF text is too large. Try a shorter document." });
    if (image && (typeof image !== "string" || !/^data:image\/(png|jpe?g|webp);base64,/i.test(image))) return res.status(400).json({ error: "Only PNG, JPG and WEBP images are supported." });
    if (image && image.length > 7_000_000) return res.status(413).json({ error: "Image is too large. Please use an image under 5 MB." });

    const schema = {
      document_type: documentType, document_number: "", po_number: "", shipment_reference: "",
      shipper: "", consignee: "", carrier: "", scac: "", container_number: "", trailer_number: "",
      pickup_date: "", delivery_date: "", delivery_address: "", product_description: "",
      sku: "", quantity: "", unit_of_measure: "", weight: "", weight_unit: "",
      pallet_count: "", carton_count: "", delivery_status: "", received_by: "",
      signature_present: "", currency: "", subtotal: "", tax: "", total: "", notes: ""
    };
    const prompt = `You are a logistics document data extraction engine. Extract only values explicitly visible in this ${documentType}. Return one JSON object with exactly these keys: ${Object.keys(schema).join(", ")}. Use empty string for missing or unreadable values. Never infer or invent values. Preserve identifiers exactly. Numeric quantity/weight/amount fields should be numbers where possible, otherwise empty string. Dates should be YYYY-MM-DD when unambiguous, otherwise preserve source text. signature_present should be "Yes", "No", or "". For fields not relevant to this document type leave blank. Include no markdown. Document filename: ${String(fileName || "").slice(0,160)}.`;
    const content = [{ type: "text", text: prompt + (text ? "\n\nDOCUMENT TEXT:\n" + text : "") }];
    if (image) content.push({ type: "image_url", image_url: { url: image } });

    const model = process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, messages: [{ role: "user", content: image ? content : prompt + "\n\nDOCUMENT TEXT:\n" + text }],
        temperature: 0.1, max_completion_tokens: 650,
        response_format: { type: "json_object" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      const message = payload?.error?.message || "Groq extraction request failed.";
      const retryMatch = message.match(/try again in ([0-9.]+)s/i);
      const retryHeader = Number(response.headers.get("retry-after"));
      const retryAfterSeconds = response.status === 429
        ? (Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : (retryMatch ? Math.ceil(Number(retryMatch[1])) : 10))
        : undefined;
      return res.status(response.status).json({ error: message, ...(retryAfterSeconds ? { retryAfterSeconds } : {}) });
    }
    let parsed;
    try { parsed = JSON.parse(payload.choices?.[0]?.message?.content || "{}"); }
    catch { return res.status(502).json({ error: "AI returned invalid JSON. Please retry." }); }
    const clean = {};
    for (const key of Object.keys(schema)) clean[key] = parsed[key] ?? "";
    clean.document_type = documentType;
    return res.status(200).json({ data: clean, confidence: "AI extracted · verify against source" });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Unexpected extraction error." });
  }
}
