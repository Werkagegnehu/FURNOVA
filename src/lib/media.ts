import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export interface UploadedImageResult {
  url: string;
  cloudinaryPublicId: string | null;
  provider: "cloudinary" | "local";
}

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mimeType === "image/avif") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  return false;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function uploadProductMedia(file: File): Promise<UploadedImageResult> {
  const ext = ALLOWED_MIME_EXTENSIONS[file.type];
  if (!ext) {
    throw new Error("Unsupported image format. Upload JPEG, PNG, WebP, or AVIF.");
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image size must be between 1 byte and 8 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidImageMagicBytes(buffer, file.type)) {
    throw new Error("File contents do not match the declared image format.");
  }

  if (isCloudinaryConfigured()) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const folder = process.env.CLOUDINARY_UPLOAD_FOLDER || "furnova";
    const timestamp = Math.floor(Date.now() / 1000);

    const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash("sha1")
      .update(signaturePayload)
      .digest("hex");

    const formData = new FormData();
    formData.append(
      "file",
      new Blob([buffer], { type: file.type }),
      `furnova-${crypto.randomUUID()}.${ext}`
    );
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Cloudinary upload failed: ${errorText.slice(0, 200)}`);
    }

    const data = (await response.json()) as {
      secure_url: string;
      public_id: string;
    };

    return {
      url: data.secure_url,
      cloudinaryPublicId: data.public_id,
      provider: "cloudinary",
    };
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const destination = path.join(uploadDir, filename);
  await fs.writeFile(destination, buffer);

  return {
    url: `/uploads/${filename}`,
    cloudinaryPublicId: null,
    provider: "local",
  };
}
