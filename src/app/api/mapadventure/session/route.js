import { cookies } from "next/headers";
import { getUser } from "@/lib/server/auth";
import { createMapadventureSession, createMapadventureSessionRevoke } from "@/lib/server/mapadventure";

export const POST = createMapadventureSession({ getUser, cookies, production: process.env.NODE_ENV === "production" });
export const DELETE = createMapadventureSessionRevoke({ cookies, production: process.env.NODE_ENV === "production" });
