import { prisma } from "@/lib/prisma";

export async function recordUserLogin(userId: string): Promise<void> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  } catch (error) {
    console.error("Unable to record last login.", error);
  }
}
