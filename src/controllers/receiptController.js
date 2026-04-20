import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { extractTextFromReceipt } from "../services/ocrService.js";
import { parseReceiptWithLLM } from "../services/llmReceiptParserService.js";
import { parseReceiptText } from "../services/receiptParserService.js";

export const extractReceipt = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Receipt image is required", 400, "FILE_REQUIRED");
  }

  const rawText = await extractTextFromReceipt(req.file.buffer);

  let parsedData;
  let parserUsed = "llm";

  try {
    parsedData = await parseReceiptWithLLM(rawText);
  } catch (error) {
    console.warn("LLM parsing failed, using fallback parser:", error.message);
    parsedData = parseReceiptText(rawText);
    parserUsed = "fallback";
  }

  return res.status(200).json({
    success: true,
    message: "Receipt processed successfully",
    data: {
      ...parsedData,
      parserUsed,
      rawText,
    },
  });
});
