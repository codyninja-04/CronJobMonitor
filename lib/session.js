import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/** Returns the authenticated user's id, or null. */
export async function getCurrentUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function getSession() {
  return getServerSession(authOptions);
}
