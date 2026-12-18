import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return apiError("Too many subscription requests. Try again shortly.", 429);
    }

    const body = await req.json();
    const parsed = newsletterSchema.parse(body);

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.email },
      create: {
        email: parsed.email,
        name: parsed.name || null,
        source: parsed.source || "footer",
        isActive: true,
      },
      update: {
        isActive: true,
        ...(parsed.name ? { name: parsed.name } : {}),
      },
    });

    return apiOk(
      {
        subscriber: {
          id: subscriber.id,
          email: subscriber.email,
        },
        message: "Thank you for joining the FURNOVA Journal & Atelier Preview.",
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
