import { requireSuperAdmin } from "@/lib/server/auth";
import { createTopicImageUploadHandler } from "@/lib/server/topic-image-upload.mjs";

export const POST = createTopicImageUploadHandler({ requireSuperAdmin, directory: "topic-material-images" });
