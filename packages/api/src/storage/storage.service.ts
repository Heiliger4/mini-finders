import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import path from "node:path";
import fs from "node:fs";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

@Injectable()
export class StorageService {
  private readonly client: S3Client | null;
  private readonly bucket: string;
  private readonly publicBase: string;
  private readonly imagesPrefix: string;
  private readonly avatarsPrefix: string;
  private readonly maxBytes: number;

  constructor(config: ConfigService) {
    // Any S3-compatible store works: Cloudflare R2 when deployed, MinIO locally.
    // MinIO needs path-style URLs (http://host:9000/bucket/key) and a real region.
    const key = config.get<string>("R2_ACCESS_KEY_ID");
    const secret = config.get<string>("R2_SECRET_ACCESS_KEY");
    const accountId = config.get<string>("R2_ACCOUNT_ID");
    const endpoint =
      config.get<string>("R2_ENDPOINT") || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined);
    this.bucket = config.get<string>("R2_BUCKET") ?? "finders";
    this.publicBase = (config.get<string>("R2_PUBLIC_BASE_URL") ?? "").replace(/\/$/, "");
    this.imagesPrefix = config.get<string>("R2_PREFIX_IMAGES") ?? "scholarship-images";
    this.avatarsPrefix = config.get<string>("R2_PREFIX_AVATARS") ?? "avatars";
    this.maxBytes = Number(config.get("MAX_UPLOAD_BYTES") || 4_194_304);
    this.client =
      key && secret && endpoint
        ? new S3Client({
            region: config.get<string>("R2_REGION") || "auto",
            endpoint,
            forcePathStyle: String(config.get("R2_FORCE_PATH_STYLE") ?? "").toLowerCase() === "true",
            credentials: { accessKeyId: key, secretAccessKey: secret },
          })
        : null;
  }

  ext(mime: string) {
    if (mime === "image/png") return "png";
    if (mime === "image/webp") return "webp";
    if (mime === "image/gif") return "gif";
    return "jpg";
  }

  async put(key: string, body: Buffer, contentType: string) {
    if (this.client && this.publicBase) {
      try {
        await this.client.send(
          new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: body,
            ContentType: contentType,
          }),
        );
        return `${this.publicBase}/${key}`;
      } catch (err) {
        if (process.env.VERCEL) {
          console.error("[StorageService] R2 upload failed:", err);
          throw new ServiceUnavailableException("Could not upload the file to storage. Check the R2_* settings.");
        }
        console.warn("[StorageService] R2 upload failed, using local disk fallback:", err);
      }
    }

    // Serverless disks are read-only and not shared between instances, so a deployed
    // site must use R2. The local folder below is only for development.
    if (process.env.VERCEL) {
      throw new ServiceUnavailableException(
        "File storage is not configured. Set R2_ACCOUNT_ID (or R2_ENDPOINT), R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and R2_PUBLIC_BASE_URL.",
      );
    }

    try {
      const uploadDir = path.resolve(process.cwd(), "uploads");
      const filePath = path.resolve(uploadDir, key);
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      await fs.promises.writeFile(filePath, body);

      const appUrl = process.env.API_URL || "http://localhost:4000/api";
      const baseUrl = appUrl.replace(/\/+$/, "");
      return `${baseUrl}/uploads/files/${key}`;
    } catch (diskErr) {
      console.error("[StorageService] Disk write failed:", diskErr);
      return `data:${contentType};base64,${body.toString("base64")}`;
    }
  }

  async deleteByUrl(url?: string | null) {
    if (!url) return;
    try {
      let key = "";
      if (this.publicBase && url.startsWith(this.publicBase)) {
        key = url.slice(this.publicBase.length).replace(/^\/+/, "");
      } else if (url.includes("/uploads/files/")) {
        key = url.split("/uploads/files/")[1] ?? "";
      }
      if (!key) return;

      if (this.client) {
        await this.client.send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
          }),
        ).catch((err) => console.warn("[StorageService] R2 delete warning:", err));
      }

      const uploadDir = path.resolve(process.cwd(), "uploads");
      const filePath = path.resolve(uploadDir, key);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
    } catch (err) {
      console.warn("[StorageService] deleteByUrl failed:", err);
    }
  }

  async uploadImage(file: Express.Multer.File, kind: string) {
    this.assertFile(file);
    const ext = this.ext(file.mimetype);
    const stamp = Date.now();
    const key =
      kind === "cover"
        ? `${this.imagesPrefix}/cover-${stamp}.${ext}`
        : kind === "scholarship"
          ? `${this.imagesPrefix}/sch-${stamp}.${ext}`
          : `${this.imagesPrefix}/content-${stamp}.${ext}`;
    const url = await this.put(key, file.buffer, file.mimetype);
    return { url };
  }

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    this.assertFile(file);
    const ext = this.ext(file.mimetype);
    const url = await this.put(
      `${this.avatarsPrefix}/${userId}/avatar.${ext}`,
      file.buffer,
      file.mimetype,
    );
    return { url };
  }

  async uploadScholarshipPng(id: string, body: Buffer) {
    return this.put(`${this.imagesPrefix}/${id}.png`, body, "image/png");
  }

  async uploadScholarship(id: string, body: Buffer, contentType: string) {
    const ext = this.ext(contentType);
    return this.put(`${this.imagesPrefix}/${id}.${ext}`, body, contentType);
  }

  private assertFile(file?: Express.Multer.File) {
    if (!file) throw new BadRequestException("File is required");
    if (!ALLOWED.has(file.mimetype)) {
      throw new BadRequestException("Unsupported image type");
    }
    if (file.size > this.maxBytes) {
      throw new BadRequestException(`File exceeds the ${Math.round(this.maxBytes / 1_048_576)}MB limit`);
    }
  }
}
