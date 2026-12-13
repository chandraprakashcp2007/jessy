// Load .env before any module reads process.env (AI and payment keys live there).
import { ENV_FILE_LOADED } from "./env";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe, BadRequestException } from "@nestjs/common";
import { AppModule } from "./app.module";
import { closeStore, hydrateAll, persistenceHealth } from "./persistence/store";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";

/**
 * Refuse to start a production API with the well-known development fallback secrets:
 * anyone could forge an admin token with them.
 */
function assertProductionSecrets() {
  const env = process.env as Record<string, string | undefined>;
  if (env["NODE_ENV"] !== "production") return;
  const missing = ["JWT_SECRET", "JWT_REFRESH_SECRET"].filter((key) => !env[key] || env[key]!.length < 32);
  if (missing.length) {
    throw new Error(`Refusing to start in production: set ${missing.join(" and ")} (at least 32 characters).`);
  }
}

async function bootstrap() {
  assertProductionSecrets();
  // rawBody: payment webhooks are verified against the exact bytes Razorpay signed.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });

  // Load every stored collection before any request or module init (seeding) runs.
  const store = await hydrateAll();
  console.log(`💾 Persistence: ${store.backend} — ${store.documents} documents in ${store.collections} collections`);
  app.enableShutdownHooks();
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void closeStore().finally(() => process.exit(0));
    });
  }

  // Studio uploads send base64 images as JSON; allow up to 6 MB at the parser level.
  // Per-image limits (2 MB) and magic-byte validation are enforced in DesignsService.
  app.useBodyParser("json", { limit: "6mb" });
  app.useBodyParser("urlencoded", { limit: "6mb", extended: true });

  // Enable CORS for the frontend
  app.enableCors({
    origin: (process.env as Record<string, string | undefined>)["CORS_ALLOWED_ORIGINS"]?.split(",") || ["http://localhost:3000"],
    credentials: true,
  });

  // Global validation pipe with strict DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      exceptionFactory: (errors) => {
        const messages = errors
          .flatMap((err) =>
            Object.values(err.constraints ?? {}).map((msg) => msg)
          );
        throw new BadRequestException(messages.join("; "));
      },
    })
  );

  // Swagger (OpenAPI) documentation — available at /api/docs when enabled
  // Off by default in production (it maps every route); opt in with SWAGGER_ENABLED=true.
  const swaggerSetting = (process.env as Record<string, string | undefined>)["SWAGGER_ENABLED"];
  const swaggerEnabled =
    process.env["NODE_ENV"] === "production" ? swaggerSetting === "true" : swaggerSetting !== "false";
  if (swaggerEnabled) {
    const { SwaggerModule, DocumentBuilder } = await import("@nestjs/swagger");
    const config = new DocumentBuilder()
      .setTitle("Spized India API")
      .setDescription(
        "Backend API for the Spized India sportswear e-commerce platform. " +
          "All payment, AI, and voice calls are proxied through the backend; never expose API keys to the frontend."
      )
      .setVersion("0.0.1")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("api/docs", app, document);
  }

  // Serve a tiny health endpoint
  app.getHttpAdapter().get("/health", (_req, res: any) => {
    res.json({ status: "ok", service: "spized-api", persistence: persistenceHealth(), timestamp: new Date().toISOString() });
  });

  // Static assets placeholder (production would serve from S3/CDN)
  // app.useStaticAssets(join(__dirname, "..", "public"));

  // Treat an empty/blank PORT (a bare `PORT=` in .env) as unset: parseInt("") is NaN,
  // and a NaN port makes the server bind to a random port instead of 4000.
  const configuredPort = ((process.env as Record<string, string | undefined>)["PORT"] ?? "").trim();
  const parsedPort = parseInt(configuredPort, 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000;
  await app.listen(port);
  console.log(
    ENV_FILE_LOADED
      ? `🔑 Environment loaded from ${ENV_FILE_LOADED}`
      : "⚠️  No .env file found; using the shell environment only"
  );
  console.log(`\n🚀 Spized India API running on http://localhost:${port}`);
  console.log(`📖 Swagger docs at http://localhost:${port}/api/docs (when enabled)\n`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
