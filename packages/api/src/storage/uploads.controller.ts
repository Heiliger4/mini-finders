import { Controller, Get, NotFoundException, Param, Post, Query, Req, StreamableFile, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Public, Roles } from "../common/decorators";
import { StorageService } from "../storage/storage.service";
import { imageUpload } from "../common/upload";
import { createReadStream, existsSync } from "node:fs";
import { resolve, sep } from "node:path";

@Controller("uploads")
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  @Roles("manager")
  @Post("image")
  @UseInterceptors(FileInterceptor("file", imageUpload))
  upload(@UploadedFile() file: Express.Multer.File, @Query("kind") kind = "content") {
    return this.storage.uploadImage(file, kind);
  }

  @Public()
  @Get("files/*")
  serveFile(@Param('0') paramPath: string, @Req() req: any) {
    const rawPath = typeof paramPath === "string" ? paramPath : String(req.params?.[0] || req.url.replace(/^.*\/uploads\/files\//, ""));
    const cleanPath = decodeURIComponent(rawPath.split("?")[0] || "");
    const uploadsDir = resolve(process.cwd(), "uploads");
    const filePath = resolve(uploadsDir, cleanPath);
    // "../" in the path (plain or URL-encoded) must not reach files outside uploads/.
    if (!filePath.startsWith(uploadsDir + sep) || cleanPath.includes("\0")) {
      throw new NotFoundException("File not found");
    }
    if (!existsSync(filePath)) {
      throw new NotFoundException("File not found");
    }
    const fileStream = createReadStream(filePath);
    const mimeType = cleanPath.endsWith(".png")
      ? "image/png"
      : cleanPath.endsWith(".webp")
        ? "image/webp"
        : cleanPath.endsWith(".gif")
          ? "image/gif"
          : "image/jpeg";
    return new StreamableFile(fileStream, { type: mimeType });
  }
}
