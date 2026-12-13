import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  Query,
} from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from "@nestjs/swagger";
import { VoiceService } from "./voice.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("voice")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("voice")
export class VoiceController {
  constructor(private readonly voice: VoiceService) {}

  @Post("transcribe")
  @ApiOperation({ summary: "Transcribe audio to text (speech-to-text)" })
  async transcribe(
    @Req() req: ExpressRequest,
    @Body()
    body: { language: string; audioBase64: string; mimeType: string }
  ) {
    const text = await this.voice.transcribe(
      body.language,
      body.audioBase64,
      body.mimeType
    );
    return { success: true, data: { text } };
  }

  @Post("converse")
  @ApiOperation({ summary: "Send a message to the voice assistant and get a reply" })
  async converse(
    @Req() req: ExpressRequest,
    @Body()
    body: {
      language: string;
      text: string;
      viaVoice?: boolean;
      audioBase64?: string;
      mimeType?: string;
    }
  ) {
    const response = await this.voice.converse(
      body.language,
      body.text,
      body.viaVoice ?? false,
      body.audioBase64,
      body.mimeType
    );
    return { success: true, data: response };
  }

  @Get("languages")
  @ApiOperation({ summary: "Get supported voice languages" })
  async languages() {
    return this.voice.getSupportedLanguages();
  }

  @Get("language-check")
  @ApiOperation({
    summary:
      "Quality-bar check: can the device/server handle this language for voice? (best-effort)",
  })
  async languageCheck(
    @Req() req: ExpressRequest,
    @Query("language") language: string
  ) {
    if (!language) {
      return { success: false, message: "language query is required" };
    }
    return { success: true, data: await this.voice.checkLanguageAvailability(language) };
  }
}
