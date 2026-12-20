import { randomInt, randomUUID } from "node:crypto";
import { BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

/** Shown to the admin once, to pass on. Only a hash of the password is stored. */
export type TemporaryLogin = { email: string; password: string };

// No letters or digits that look alike, because people copy these by hand.
const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makePassword = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("")).join("-");

export function readEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException("Enter a valid email address.");
  return email;
}

/**
 * The account with this email, or a new one with a temporary password. Someone who already has
 * an account keeps it, so nobody ends up with two logins and no existing password changes.
 */
export async function findOrCreateLogin(prisma: PrismaClient, input: { email: unknown; name: unknown }): Promise<{ user: { id: string; name: string; email: string }; login?: TemporaryLogin }> {
  const email = readEmail(input.email);
  const select = { id: true, name: true, email: true } as const;
  const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { ...select, community: { select: { user_id: true } } } });
  if (existing?.community) throw new BadRequestException("That address belongs to a community. Enter a person's email.");
  if (existing) return { user: existing };

  const name = typeof input.name === "string" ? input.name.trim().slice(0, 120) : "";
  if (!name) throw new BadRequestException(`${email} has no account yet. Enter the person's full name to create one.`);
  const password = makePassword();
  const id = randomUUID();
  const user = await prisma.user.create({
    data: {
      id,
      name,
      email,
      mustChangePassword: true,
      roles: { create: { role: "user" } },
      profile: { create: { full_name: name } },
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(password) } },
    },
    select,
  });
  return { user, login: { email, password } };
}

/** A fresh temporary password, only for someone who has not chosen their own yet. */
export async function renewTemporaryLogin(prisma: PrismaClient, userId: string): Promise<TemporaryLogin> {
  const user = await prisma.user.findFirst({ where: { id: userId, mustChangePassword: true }, select: { email: true } });
  if (!user) throw new BadRequestException("They already chose their own password. They can use “Forgot password” on the sign-in page.");
  const password = makePassword();
  await prisma.account.updateMany({ where: { userId, providerId: "credential" }, data: { password: await hashPassword(password) } });
  return { email: user.email, password };
}
