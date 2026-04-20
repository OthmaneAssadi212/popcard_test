import OpenAI from "openai";
import { AppError } from "../utils/AppError.js";
import dotenv from "dotenv";
dotenv.config();
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const receiptSchema = {
  name: "receipt_extraction",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      amount: {
        type: ["number", "null"],
      },
      date: {
        type: ["string", "null"],
      },
      reference: {
        type: ["string", "null"],
      },
      confidence: {
        type: "string",
        enum: ["high", "low"],
      },
    },
    required: ["amount", "date", "reference", "confidence"],
  },
};

const normalizeLines = (rawText) => {
  return rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
};

const isValidISODate = (value) => {
  if (value === null) return true;

  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
};

const supportsAmount = (rawText, amount) => {
  if (amount === null) return false;

  const lines = normalizeLines(rawText);
  const formatted = amount.toFixed(2);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (/total|amount|subtotal|subotal|tax/i.test(line)) {
      for (let j = i; j <= Math.min(i + 3, lines.length - 1); j += 1) {
        if (lines[j].includes(formatted)) {
          return true;
        }
      }
    }
  }

  return rawText.includes(formatted);
};

const supportsDate = (rawText, date) => {
  if (!date) return false;

  const [yyyy, mm, dd] = date.split("-");
  const variants = [
    `${dd}-${mm}-${yyyy}`,
    `${dd}/${mm}/${yyyy}`,
    `${yyyy}-${mm}-${dd}`,
    `${yyyy}/${mm}/${dd}`,
    `${dd}-${mm}-${yyyy.slice(2)}`,
    `${dd}/${mm}/${yyyy.slice(2)}`,
  ];

  return variants.some((variant) => rawText.includes(variant));
};

const supportsReference = (rawText, reference) => {
  if (!reference) return false;

  const escaped = reference.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const patterns = [
    new RegExp(`trx\\s*#?\\s*${escaped}`, "i"),
    new RegExp(`ref(?:erence)?\\s*#?\\s*${escaped}`, "i"),
    new RegExp(`ticket\\s*#?\\s*${escaped}`, "i"),
    new RegExp(`receipt\\s*#?\\s*${escaped}`, "i"),
    new RegExp(`invoice\\s*#?\\s*${escaped}`, "i"),
  ];

  return patterns.some((pattern) => pattern.test(rawText));
};

const isNoisyOCR = (rawText) => {
  const lines = normalizeLines(rawText);

  let suspiciousScore = 0;

  for (const line of lines) {
    if (/change/i.test(line)) suspiciousScore += 1;
    if (/cash/i.test(line)) suspiciousScore += 1;
    if (/subotal/i.test(line)) suspiciousScore += 1;
    if (/^\$\-\d+(\.\d{2})?$/.test(line)) suspiciousScore += 2;
    if (/^\d+\s+\d+\.\d{2}$/.test(line)) suspiciousScore += 1;
    if (/with\$\d+\.\d{2}/i.test(line)) suspiciousScore += 1;
    if (/^[\$\d\.\s]+$/.test(line) && line.replace(/\s/g, "").length <= 6) {
      suspiciousScore += 1;
    }
  }

  return suspiciousScore >= 3;
};

const computeConfidence = (rawText, parsed) => {
  const amountSupported = supportsAmount(rawText, parsed.amount);
  const dateSupported = supportsDate(rawText, parsed.date);
  const referenceSupported = supportsReference(rawText, parsed.reference);

  const allFieldsClearlyPresent =
    amountSupported && dateSupported && referenceSupported;

  if (!allFieldsClearlyPresent) {
    return "low";
  }

  if (isNoisyOCR(rawText)) {
    return "low";
  }

  return "high";
};

const sanitizeParsedReceipt = (rawText, parsed) => {
  const safe = {
    amount: parsed.amount ?? null,
    date: parsed.date ?? null,
    reference: parsed.reference ?? null,
    confidence: parsed.confidence ?? "low",
  };

  if (
    safe.amount !== null &&
    (!Number.isFinite(safe.amount) || safe.amount <= 0)
  ) {
    safe.amount = null;
  }

  if (!isValidISODate(safe.date)) {
    safe.date = null;
  }

  if (safe.reference !== null) {
    const cleanedReference = String(safe.reference).trim();
    safe.reference = cleanedReference.length >= 3 ? cleanedReference : null;
  }

  safe.confidence = computeConfidence(rawText, safe);

  return safe;
};

export const parseReceiptWithLLM = async (rawText) => {
  if (!rawText || typeof rawText !== "string") {
    throw new AppError("Raw OCR text is required", 400, "INVALID_RAW_TEXT");
  }

  try {
    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text:
                "You extract receipt data from OCR text. " +
                "Return only valid JSON matching the schema. " +
                "Do not invent missing values. " +
                "If date or reference is unclear, return null. " +
                "Prefer values explicitly supported by the OCR text. " +
                "If OCR looks messy or any field is inferred rather than explicit, confidence must be 'low'. " +
                "Use confidence='high' only when amount, date, and reference are all clearly supported by the OCR text. " +
                "Dates must be YYYY-MM-DD. " +
                "Reference should be a transaction/ticket/reference identifier, not an item quantity like 1x or 2x.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Extract structured receipt data from this OCR text:\n\n${rawText}`,
            },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: receiptSchema.name,
          strict: receiptSchema.strict,
          schema: receiptSchema.schema,
        },
      },
    });

    const jsonText = response.output_text;
    const parsed = JSON.parse(jsonText);

    return sanitizeParsedReceipt(rawText, parsed);
  } catch (error) {
    if (error.status === 429) {
      throw new AppError(
        "LLM quota exceeded. Falling back to local parser.",
        503,
        "LLM_QUOTA_EXCEEDED"
      );
    }

    throw new AppError(
      error.message || "LLM receipt parsing failed",
      500,
      "LLM_PARSE_FAILED"
    );
  }
};