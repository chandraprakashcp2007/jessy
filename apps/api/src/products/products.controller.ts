import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  DefaultValuePipe,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger";
import { ProductsService } from "./products.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("products")
@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOperation({ summary: "List products with filters, search, sort, and pagination" })
  async list(
    @Query("category") category?: string,
    @Query("q") q?: string,
    @Query("sort") sort?: string,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query("pageSize", new DefaultValuePipe(20), ParseIntPipe) pageSize?: number
  ) {
    return this.products.findAll({ category, q, sort, page, pageSize });
  }

  @Get("featured")
  @ApiOperation({ summary: "Featured products" })
  async featured() {
    return this.products.featured();
  }

  @Get("bestsellers")
  @ApiOperation({ summary: "Best-selling products" })
  async bestSellers() {
    return this.products.bestSellers();
  }

  @Get("categories")
  @ApiOperation({ summary: "Product categories" })
  async categories() {
    return this.products.categories();
  }

  @Get(":slug")
  @ApiOperation({ summary: "Get a single product by slug" })
  async getOne(@Param("slug") slug: string) {
    const result = await this.products.findBySlug(slug);
    if (!result?.data) {
      return { success: false, message: "Product not found." };
    }
    return result;
  }

  @Get(":slug/variants")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get variants for a product (auth required for price/availability)" })
  async variants(@Param("slug") slug: string) {
    // In production, return ProductVariant[] for the product.
    return { success: true, data: [], message: "Variant endpoint — wire Prisma in production." };
  }

  @Get(":slug/price")
  @ApiOperation({ summary: "Get the price for a product at a given quantity" })
  async price(
    @Param("slug") slug: string,
    @Query("quantity", new DefaultValuePipe(1), ParseIntPipe) quantity: number
  ) {
    return this.products.getPrice(slug, quantity);
  }

  @Get(":slug/size-chart")
  @ApiOperation({ summary: "Get the size chart for a product in centimetres" })
  async sizeChart(@Param("slug") slug: string) {
    return this.products.getSizeChart(slug);
  }

  @Get(":slug/sample")
  @ApiOperation({ summary: "Check whether a sample is available for a product" })
  async sample(@Param("slug") slug: string) {
    return this.products.sampleEligibility(slug);
  }
}
