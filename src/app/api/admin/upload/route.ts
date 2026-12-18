import { NextRequest } from "next/server";
import { uploadProductMedia } from "@/lib/media";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAdminUser,
} from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`admin:upload:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return apiError("Upload rate limit exceeded.", 429);
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return apiError("An image file is required under field 'file'.", 400);
    }

    const uploaded = await uploadProductMedia(file);
    return apiOk(uploaded, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
