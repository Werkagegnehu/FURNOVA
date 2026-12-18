import { revokeCurrentSession } from "@/lib/auth";
import { apiOk } from "@/lib/api-helpers";

export async function POST() {
  await revokeCurrentSession();
  return apiOk({ success: true });
}
