import { getBearerToken, getUser } from "@/lib/server/auth";
import { createGameHandlers } from "@/lib/server/games.mjs";

const handlers = createGameHandlers({ getBearerToken, getUser }, "mapadventure");
export const GET = handlers.GET;
export const POST = handlers.POST;
