import { PUBLIC_CACHE } from "../common/limits";
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Header } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";

@Controller("destinations")
export class DestinationsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get()
  @Header("Cache-Control", PUBLIC_CACHE)
  list(@Query("limit") limit?: string) {
    return this.prisma.destination.findMany({
      take: Math.min(50, Number(limit) || 8),
      orderBy: { scholarship_count: "desc" },
    });
  }

  @Roles("manager")
  @Post()
  create(@Body() body: Record<string, unknown>) {
    return this.prisma.destination.create({ data: body as never });
  }

  @Roles("manager")
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.destination.update({ where: { id }, data: body as never });
  }

  @Roles("manager")
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.prisma.destination.delete({ where: { id } });
  }
}
