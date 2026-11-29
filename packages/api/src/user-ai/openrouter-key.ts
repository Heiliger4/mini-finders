import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

function secretKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required to store an OpenRouter key");
  return scryptSync(secret, "finders-user-openrouter", 32);
}

export function sealOpenRouterKey(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function openOpenRouterKey(packed: string) {
  const [ver, ivB, tagB, encB] = packed.split(":");
  if (ver !== "v1" || !ivB || !tagB || !encB) throw new Error("bad key");
  const decipher = createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(ivB, "base64url"));
  decipher.setAuthTag(Buffer.from(tagB, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encB, "base64url")), decipher.final()]).toString("utf8");
}
