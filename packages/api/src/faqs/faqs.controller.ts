import { PUBLIC_CACHE } from "../common/limits";
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Header } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";

@Controller("faqs")
export class FaqsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get()
  @Header("Cache-Control", PUBLIC_CACHE)
  list(@Query("limit") limit?: string) {
    return this.prisma.faq.findMany({
      orderBy: { sort_order: "asc" },
      take: Math.min(50, Number(limit) || 8),
    });
  }

  @Roles("admin")
  @Post()
  create(@Body() body: Record<string, unknown>) {
    return this.prisma.faq.create({ data: body as never });
  }

  @Roles("admin")
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.faq.update({ where: { id }, data: body as never });
  }

  @Roles("admin")
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.prisma.faq.delete({ where: { id } });
  }
}
