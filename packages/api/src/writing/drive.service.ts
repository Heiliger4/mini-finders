import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import { publicAppUrl } from "../linkedin/linkedin-config";

const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const FILES = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
// drive.file: Finders sees only the files and folders it made, never the rest of their Drive.
const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/drive.file"];
const FOLDER = "application/vnd.google-apps.folder";
const GOOGLE_DOC = "application/vnd.google-apps.document";

type Token = { access_token: string; refresh_token?: string; expires_in?: number; id_token?: string; error?: string; error_description?: string };
type DriveFile = { id: string; webViewLink?: string };

/** Thrown when Google no longer accepts the connection, so the student connects again. */
export class DriveGone extends BadRequestException {
  constructor() {
    super("Your Google Drive connection has ended. Connect it again.");
  }
}

// Saves a student's writing into their own Google Drive, in a "Finders" folder with one folder for
// each scholarship. Uses the site's Google sign-in app (GOOGLE_CLIENT_ID) with the Drive API on.
@Injectable()
export class DriveService {
  private readonly log = new Logger(DriveService.name);
  constructor(private readonly prisma: PrismaClient) {}

  private get id() {
    return process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  }
  private get secret() {
    return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  }
  get configured() {
    return Boolean(this.id && this.secret);
  }
  redirectUri() {
    return `${publicAppUrl()}/api/drive/callback`;
  }

  // The state carries the user and an expiry, signed, so the callback works on any server.
  private sign(v: string) {
    return crypto.createHmac("sha256", process.env.BETTER_AUTH_SECRET || "finders-drive").update(v).digest("base64url");
  }
  authUrl(userId: string) {
    const body = `${userId}.${Date.now() + 10 * 60_000}`;
    const q = new URLSearchParams({ client_id: this.id, redirect_uri: this.redirectUri(), response_type: "code", scope: SCOPES.join(" "), access_type: "offline", prompt: "consent", include_granted_scopes: "true", state: `${body}.${this.sign(body)}` });
    return `${AUTH}?${q}`;
  }
  userFromState(state: string) {
    const [user, exp, sig] = state.split(".");
    if (!user || !exp || !sig || Number(exp) < Date.now()) return null;
    const want = this.sign(`${user}.${exp}`);
    return want.length === sig.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig)) ? user : null;
  }

  async connect(userId: string, code: string) {
    const t = await this.token({ code, grant_type: "authorization_code", redirect_uri: this.redirectUri() });
    let email: string | null = null;
    try {
      email = (JSON.parse(Buffer.from(t.id_token?.split(".")[1] ?? "", "base64url").toString()) as { email?: string }).email ?? null;
    } catch {
      email = null;
    }
    const data = { email, access_token: t.access_token, refresh_token: t.refresh_token ?? null, expires_at: new Date(Date.now() + (t.expires_in ?? 3600) * 1000) };
    // A new account may be a different Drive: its folders start again.
    await this.prisma.driveConnection.upsert({ where: { user_id: userId }, create: { user_id: userId, ...data }, update: { ...data, folder_id: null } });
    await this.prisma.writingProject.updateMany({ where: { user_id: userId }, data: { drive_folder_id: null } });
  }

  async status(userId: string) {
    const row = await this.prisma.driveConnection.findUnique({ where: { user_id: userId }, select: { email: true } });
    return { configured: this.configured, connected: Boolean(row), email: row?.email ?? null };
  }

  async disconnect(userId: string) {
    const row = await this.prisma.driveConnection.findUnique({ where: { user_id: userId } });
    if (!row) return;
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(row.refresh_token ?? row.access_token)}`, { method: "POST" }).catch(() => null);
    await this.prisma.driveConnection.delete({ where: { user_id: userId } });
    await this.prisma.writingProject.updateMany({ where: { user_id: userId }, data: { drive_folder_id: null } });
  }

  /**
   * Puts a document in the student's Drive, in Finders / <scholarship>. Replaces the file it saved
   * before, if that is still there. An essay becomes a Google Doc; a resume is the PDF.
   */
  async save(userId: string, doc: { id: string; title: string; drive_file_id: string | null }, project: { id: string; title: string; drive_folder_id: string | null }, file: { kind: "doc"; html: string } | { kind: "pdf"; bytes: Buffer }) {
    const conn = await this.prisma.driveConnection.findUnique({ where: { user_id: userId } });
    if (!conn) throw new BadRequestException("Connect your Google Drive first.");
    const token = await this.fresh(userId, conn);
    const root = await this.folder(token, conn.folder_id, "Finders", null, (id) => this.prisma.driveConnection.update({ where: { user_id: userId }, data: { folder_id: id } }));
    const folder = await this.folder(token, project.drive_folder_id, project.title.slice(0, 120), root, (id) => this.prisma.writingProject.update({ where: { id: project.id }, data: { drive_folder_id: id } }));
    const name = file.kind === "pdf" ? `${doc.title}.pdf` : doc.title;
    const media = file.kind === "pdf" ? { type: "application/pdf", body: file.bytes } : { type: "text/html", body: Buffer.from(file.html, "utf8") };
    let saved: DriveFile | null = null;
    if (doc.drive_file_id) saved = await this.upload(token, `${UPLOAD}/${doc.drive_file_id}?uploadType=multipart&fields=id,webViewLink`, "PATCH", { name }, media).catch(() => null);
    saved ??= await this.upload(token, `${UPLOAD}?uploadType=multipart&fields=id,webViewLink`, "POST", { name, parents: [folder], ...(file.kind === "doc" ? { mimeType: GOOGLE_DOC } : {}) }, media);
    await this.prisma.writingDocument.update({ where: { id: doc.id }, data: { drive_file_id: saved.id, drive_url: saved.webViewLink ?? null } });
    return { url: saved.webViewLink ?? null };
  }

  // ----

  private async token(params: Record<string, string>) {
    const res = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: this.id, client_secret: this.secret, ...params }) });
    const t = (await res.json().catch(() => ({}))) as Token;
    if (!res.ok || !t.access_token) {
      this.log.warn(`Google token failed: ${t.error ?? res.status} ${t.error_description ?? ""}`.slice(0, 200));
      if (t.error === "invalid_grant") throw new DriveGone();
      throw new BadRequestException("Google did not accept the connection. Try again.");
    }
    return t;
  }

  private async fresh(userId: string, conn: { access_token: string; refresh_token: string | null; expires_at: Date | null }) {
    if (conn.expires_at && conn.expires_at.getTime() > Date.now() + 60_000) return conn.access_token;
    if (!conn.refresh_token) throw new DriveGone();
    try {
      const t = await this.token({ refresh_token: conn.refresh_token, grant_type: "refresh_token" });
      await this.prisma.driveConnection.update({ where: { user_id: userId }, data: { access_token: t.access_token, expires_at: new Date(Date.now() + (t.expires_in ?? 3600) * 1000), ...(t.refresh_token ? { refresh_token: t.refresh_token } : {}) } });
      return t.access_token;
    } catch (err) {
      if (err instanceof DriveGone) await this.prisma.driveConnection.delete({ where: { user_id: userId } }).catch(() => null);
      throw err;
    }
  }

  /** The folder we made before, while it is still there and not in the bin; otherwise a new one. */
  private async folder(token: string, known: string | null, name: string, parent: string | null, remember: (id: string) => Promise<unknown>) {
    if (known) {
      const res = await fetch(`${FILES}/${known}?fields=id,trashed`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) throw new DriveGone();
      if (res.ok && !((await res.json()) as { trashed?: boolean }).trashed) return known;
    }
    const res = await fetch(`${FILES}?fields=id`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name, mimeType: FOLDER, ...(parent ? { parents: [parent] } : {}) }) });
    if (res.status === 401) throw new DriveGone();
    if (!res.ok) throw new BadRequestException("Google Drive did not let us make a folder. Try again.");
    const { id } = (await res.json()) as DriveFile;
    await remember(id);
    return id;
  }

  private async upload(token: string, url: string, method: "POST" | "PATCH", meta: Record<string, unknown>, media: { type: string; body: Buffer }) {
    const boundary = `finders${crypto.randomBytes(8).toString("hex")}`;
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${media.type}\r\n\r\n`),
      media.body,
      Buffer.from(`\r\n--${boundary}--`),
    ]);
    const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body });
    if (res.status === 401) throw new DriveGone();
    if (!res.ok) throw new Error(`Drive upload ${res.status}`);
    return (await res.json()) as DriveFile;
  }
}
