import { AppError } from "../utils/AppError.js";

const normalizeLines = (rawText) => {
  return rawText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
};

const normalizeAmount = (value) => {
  if (!value) return null;

  const cleaned = value.replace(/[^\d,.-]/g, "").replace(",", ".");
  const amount = Number.parseFloat(cleaned);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Number(amount.toFixed(2));
};

const normalizeDate = (value) => {
  if (!value) return null;

  const cleaned = value.trim().replace(/\./g, "/").replace(/-/g, "/");
  const parts = cleaned.split("/");

  if (parts.length !== 3) {
    return null;
  }

  let day;
  let month;
  let year;

  if (parts[0].length === 4) {
    year = parts[0];
    month = parts[1];
    day = parts[2];
  } else {
    day = parts[0];
    month = parts[1];
    year = parts[2];
  }

  const yyyy = year.length === 2 ? `20${year}` : year;
  const mm = month.padStart(2, "0");
  const dd = day.padStart(2, "0");

  const isoDate = `${yyyy}-${mm}-${dd}`;
  const parsed = new Date(isoDate);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return isoDate;
};

const findNextAmountAfterIndex = (lines, startIndex) => {
  for (let i = startIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];

    if (/^(cash|change|thank you|receipt)$/i.test(line)) {
      continue;
    }

    const match = line.match(/([\d]+(?:[.,]\d{2})?)/);
    if (match?.[1]) {
      const amount = normalizeAmount(match[1]);
      if (amount) {
        return amount;
      }
    }
  }

  return null;
};

const extractAmount = (rawText) => {
  const lines = normalizeLines(rawText);

  const totalKeywords = [
    /total amount/i,
    /^total$/i,
    /^amount$/i,
    /grand total/i,
  ];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (totalKeywords.some((pattern) => pattern.test(line))) {
      const amount = findNextAmountAfterIndex(lines, i);
      if (amount) return amount;
    }

    const inlineMatch = line.match(/total(?: amount)?\s*[:\-]?\s*\$?\s*([\d.,]+)/i);
    if (inlineMatch?.[1]) {
      const amount = normalizeAmount(inlineMatch[1]);
      if (amount) return amount;
    }
  }

  return null;
};

const extractDate = (rawText) => {
  const patterns = [
    /date\s*[:\-]?\s*(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/i,
    /date\s*[:\-]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    /\b(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/,
    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/,
  ];

  for (const pattern of patterns) {
    const match = rawText.match(pattern);
    if (match?.[1]) {
      const date = normalizeDate(match[1]);
      if (date) return date;
    }
  }

  return null;
};

const extractReference = (rawText) => {
  const patterns = [
    /ref(?:erence)?\s*[:\-]?\s*([A-Z0-9\-_\/]{4,})/i,
    /receipt\s*(?:no|#|number)?\s*[:\-]?\s*([A-Z0-9\-_\/]{4,})/i,
    /ticket\s*[:\-]?\s*([A-Z0-9\-_\/]{4,})/i,
    /\b([A-Z]{2,}-\d{2,})\b/,
  ];

  for (const pattern of patterns) {
    const match = rawText.match(pattern);
    if (match?.[1]) {
      const value = match[1].trim();

      if (/^\d+x$/i.test(value)) {
        continue;
      }

      if (value.length < 4) {
        continue;
      }

      return value;
    }
  }

  return null;
};

export const parseReceiptText = (rawText) => {
  if (!rawText || typeof rawText !== "string") {
    throw new AppError("Raw OCR text is required", 400, "INVALID_RAW_TEXT");
  }

  const amount = extractAmount(rawText);
  const date = extractDate(rawText);
  const reference = extractReference(rawText);

  const confidence = amount && date && reference ? "high" : "low";

  return {
    amount,
    date,
    reference,
    confidence,
  };
};