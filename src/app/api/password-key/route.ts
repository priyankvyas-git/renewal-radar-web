import { createPasswordKey } from "@/lib/password-key";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await createPasswordKey(), { headers: { "Cache-Control": "no-store" } });
}
