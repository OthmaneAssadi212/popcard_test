import vision from "@google-cloud/vision";
import { AppError } from "../utils/AppError.js";

const client = new vision.ImageAnnotatorClient();

export const extractTextFromReceipt = async (fileBuffer) => {
  try {
    const [result] = await client.documentTextDetection({
      image: {
        content: fileBuffer,
      },
    });

    const rawText = result?.fullTextAnnotation?.text?.trim();

    if (!rawText) {
      throw new AppError(
        "No text could be extracted from the receipt",
        422,
        "OCR_EMPTY_RESULT"
      );
    }

    return rawText;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      error.message || "Cloud Vision OCR processing failed",
      500,
      "OCR_FAILED"
    );
  }
};