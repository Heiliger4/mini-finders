import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Roles } from "../../common/decorators";
import { SCRAPER_SECRET_HEADER, ScraperConnection } from "./scraper-connection";

@Controller("admin/scrape")
@Roles("super_admin")
export class ScrapeProxyController {
  constructor(private readonly connection: ScraperConnection) {}

  @Get("sites")
  sites() {
    return this.forward("GET", "/sites");
  }

  @Post("sites")
  addSite(@Body() body: { name?: string; baseUrl?: string }) {
    if (!body.name?.trim() || !body.baseUrl?.trim()) {
      throw new BadRequestException("name and baseUrl are required");
    }
    return this.forward("POST", "/sites", body);
  }

  @Delete("sites/:id")
  removeSite(@Param("id") id: string) {
    return this.forward("DELETE", `/sites/${id}`);
  }

  @Post("sites/:id/run")
  start(@Param("id") id: string) {
    return this.forward("POST", `/sites/${id}/run`);
  }

  @Get("sites/:id/progress")
  progress(@Param("id") id: string) {
    return this.forward("GET", `/sites/${id}/progress`);
  }

  @Get("catalogue")
  catalogue() {
    return this.forward("GET", "/catalogue");
  }

  @Post("enrich")
  enrich() {
    return this.forward("POST", "/enrich");
  }

  @Post("refill")
  refill() {
    return this.forward("POST", "/refill");
  }

  @Post("catalogue/clear")
  clear(@Body() body: { ids?: string[] }) {
    return this.forward("POST", "/catalogue/clear", body);
  }

  @Post()
  run(@Body() body: { site?: string }) {
    if (!body.site) throw new BadRequestException("site is required");
    return this.forward("POST", "", body);
  }

  private async forward(method: string, path: string, body?: unknown) {
    const { url: base, secret } = await this.connection.get();
    try {
      const res = await fetch(`${base}/api/admin/scrape${path}`, {
        method,
        headers: { "content-type": "application/json", ...(secret ? { [SCRAPER_SECRET_HEADER]: secret } : {}) },
        body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(body ?? {}),
        signal: AbortSignal.timeout(45000),
      });
      const text = await res.text();
      const data = text ? (JSON.parse(text) as unknown) : null;
      if (res.status === 401) {
        throw new ServiceUnavailableException("The scraper refused the connection secret. Check System settings → Scraper.");
      }
      if (!res.ok) throw new HttpException(data ?? "Scraper request failed", res.status);
      return data;
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ServiceUnavailableException(
        "The scraper is not reachable. Start it (with Ollama and the page fetcher), or check its address in System settings → Scraper.",
      );
    }
  }
}
