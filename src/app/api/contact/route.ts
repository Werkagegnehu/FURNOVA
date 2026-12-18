import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`contact:${ip}`, 6, 60_000);
    if (!rate.allowed) {
      return apiError("Too many inquiries sent. Please wait a minute.", 429);
    }

    const body = await req.json();
    const parsed = contactSchema.parse(body);

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        subject: parsed.subject,
        message: parsed.message,
      },
    });

    return apiOk(
      {
        inquiryId: inquiry.id,
        message:
          "Your message has been received by our Addis Ababa & International Design Concierge.",
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
