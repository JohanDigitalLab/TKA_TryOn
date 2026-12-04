import { requireAdminPermission } from "@/lib/server/auth";
import { createTqbsPost } from "@/lib/server/tqbs-import";

// Authenticated, bounded and revalidated; persistence intentionally unavailable
// until the missing owner engine and metadata transaction are audited.
export const POST = createTqbsPost({ requireAdminPermission });
