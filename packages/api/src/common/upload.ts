import { memoryStorage } from "multer";

export const imageUpload = {
  storage: memoryStorage(),
  // Vercel rejects request bodies over 4.5MB before they reach the function.
  limits: { fileSize: Number(process.env.MAX_UPLOAD_BYTES) || 4_194_304 },
};
