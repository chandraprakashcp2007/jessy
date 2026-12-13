import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Req,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger";
import { RateLimit, RateLimitGuard } from "../common/rate-limit.guard";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { Request as ExpressRequest } from "express";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 3600)
  @ApiOperation({ summary: "Register a new user account" })
  @ApiResponse({ status: 201, description: "User created; verification may be required." })
  async register(@Body() dto: RegisterDto) {
    const result = await this.authService.register(dto);
    return {
      success: true,
      data: result,
      message:
        "Account created. Check your email to verify your account before logging in.",
    };
  }

  @Post("login")
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 300)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Sign in with email and password" })
  @ApiResponse({ status: 200, description: "Returns access and refresh tokens." })
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.validateUser(dto);
    if (!result) {
      throw new BadRequestException("Invalid email or password.");
    }
    return {
      success: true,
      data: result,
      message: "Signed in successfully.",
    };
  }

  @Post("refresh")
  @UseGuards(RateLimitGuard)
  @RateLimit(60, 300)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Refresh an access token using a refresh token" })
  async refresh(@Body() dto: RefreshTokenDto) {
    const result = await this.authService.refreshToken(dto.refreshToken);
    if (!result) {
      throw new BadRequestException("Invalid or expired refresh token.");
    }
    return { success: true, data: result };
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Sign out the current user" })
  async logout(@Req() req: ExpressRequest, @Body() body: { refreshToken?: string; allDevices?: boolean }) {
    const userId = (req.user as any).id;
    await this.authService.revoke(userId, body?.allDevices ? undefined : body?.refreshToken);
    return { success: true, message: "Signed out." };
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current user profile" })
  @ApiResponse({ status: 200, description: "Current authenticated user." })
  async me(@Req() req: ExpressRequest) {
    const user = await this.authService.findById((req.user as any).id);
    return { success: true, data: user };
  }
}
