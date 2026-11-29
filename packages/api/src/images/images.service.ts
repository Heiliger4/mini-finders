import { ownStorageHosts, safeFetch } from "../common/safe-fetch";
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { isBrokenCover, stockCover } from "../common/covers";
import { StorageService } from "../storage/storage.service";
import { isAggregateTitle } from "../common/util";

@Injectable()
export class ImagesService {
  private readonly drawing = new Map<string, Promise<{ image_url: string | null }>>();

  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: StorageService,
  ) {}

  generate(id: string, sourceUrl?: string | null, replace = false, _draw = true) {
    const current = this.drawing.get(id);
    if (current) return current;
    const job = this.place(id, sourceUrl, replace).finally(() => this.drawing.delete(id));
    this.drawing.set(id, job);
    return job;
  }

  private async place(id: string, sourceUrl?: string | null, replace = false) {
    const row = await this.prisma.scholarship.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Scholarship not found");
    if (!replace && row.image_url && !isBrokenCover(row.image_url)) return { image_url: row.image_url };
    if (isAggregateTitle(row.title)) return { image_url: null };

    const scraped = await this.fetchPicture(sourceUrl);
    const image_url = scraped
      ? await this.storage.uploadScholarship(id, scraped.body, scraped.type)
      : stockCover(id);
    await this.prisma.scholarship.update({ where: { id }, data: { image_url, last_updated: new Date() } });
    return { image_url };
  }

  private async fetchPicture(url?: string | null) {
    if (!url || !/^https?:\/\//i.test(url) || url.includes("unsplash.com") || /\.svg(\?|$)/i.test(url)) return null;
    try {
      const res = await safeFetch(url, { signal: AbortSignal.timeout(15000) }, { allowHosts: ownStorageHosts() });
      const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
      if (!res.ok || !type.startsWith("image/")) return null;
      const body = Buffer.from(await res.arrayBuffer());
      if (body.length < 8000 || body.length > 5_000_000) return null;
      return { body, type };
    } catch {
      return null;
    }
  }
}
