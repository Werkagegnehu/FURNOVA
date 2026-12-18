import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAdminUser,
} from "@/lib/api-helpers";

const customerUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    if (id === auth.user.id) {
      return apiError("You cannot deactivate or demote your own admin account.", 400);
    }

    const body = await req.json();
    const parsed = customerUpdateSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.role ? { role: parsed.role } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (parsed.isActive === false) {
      await prisma.session.deleteMany({ where: { userId: id } });
    }

    return apiOk({ customer: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
