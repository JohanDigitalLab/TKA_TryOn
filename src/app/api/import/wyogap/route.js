import { requireAdminPermission } from "@/lib/server/auth";
import { createWyogapPost } from "@/lib/server/wyogap-import";

// Default Node runtime; explicit segment runtime is incompatible with Cache Components.
export const POST = createWyogapPost({ requireAdminPermission });
