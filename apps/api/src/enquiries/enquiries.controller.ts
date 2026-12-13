import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { EnquiriesService, EnquiryInput } from "./enquiries.service";
import { RateLimit, RateLimitGuard } from "../common/rate-limit.guard";

/** Public forms. Rate limited per IP; a hidden honeypot field filters simple bots. */
@ApiTags("enquiries")
@UseGuards(RateLimitGuard)
@Controller()
export class EnquiriesController {
  constructor(private readonly enquiries: EnquiriesService) {}

  @Post("contact")
  @RateLimit(5, 600)
  @ApiOperation({ summary: "Send a contact, careers, bulk or support enquiry" })
  async contact(@Body() body: EnquiryInput) {
    return this.enquiries.create(body ?? {});
  }

  @Post("newsletter/subscribe")
  @HttpCode(200)
  @RateLimit(10, 600)
  async subscribe(@Body() body: { email?: unknown; source?: unknown }) {
    return this.enquiries.subscribe(body?.email, body?.source);
  }

  @Post("newsletter/unsubscribe")
  @HttpCode(200)
  @RateLimit(20, 600)
  async unsubscribe(@Body() body: { token?: unknown }) {
    return this.enquiries.unsubscribe(body?.token);
  }
}
