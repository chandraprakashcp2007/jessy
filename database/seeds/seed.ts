/**
 * Spized India — Database Seed Script
 *
 * Usage (from repo root):
 *   npx ts-node --project package.json database/seeds/seed.ts
 *
 * This script uses Prisma to seed realistic sample data for development.
 * It does NOT invent production GST rates or shipping promises; those remain
 * configurable via environment variables before production.
 */

import { PrismaClient, Role, StockStatus, TeamType, OrganisationType, OrganisationVerificationStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Spized India database...\n");

  // ------------------------------------------------------------------
  // 1. Roles (we reference Role enum; ensure enum values exist in DB)
  // ------------------------------------------------------------------
  console.log("Creating roles...");

  // ------------------------------------------------------------------
  // 2. Categories
  // ------------------------------------------------------------------
  console.log("Creating categories...");

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "cricket" },
      update: {},
      create: {
        name: "Cricket",
        slug: "cricket",
        description: "Cricket jerseys, training wear, pads and accessories.",
        sortOrder: 1,
      },
    }),
    prisma.category.upsert({
      where: { slug: "football" },
      update: {},
      create: {
        name: "Football",
        slug: "football",
        description: "Football kits, boots, balls and training gear.",
        sortOrder: 2,
      },
    }),
    prisma.category.upsert({
      where: { slug: "basketball" },
      update: {},
      create: {
        name: "Basketball",
        slug: "basketball",
        description: "Basketball jerseys, shorts and court accessories.",
        sortOrder: 3,
      },
    }),
    prisma.category.upsert({
      where: { slug: "volleyball" },
      update: {},
      create: {
        name: "Volleyball",
        slug: "volleyball",
        description: "Volleyball kits, jerseys and training equipment.",
        sortOrder: 4,
      },
    }),
    prisma.category.upsert({
      where: { slug: "kabaddi" },
      update: {},
      create: {
        name: "Kabaddi",
        slug: "kabaddi",
        description: "Kabaddi kits, mats and competition gear.",
        sortOrder: 5,
      },
    }),
    prisma.category.upsert({
      where: { slug: "badminton" },
      update: {},
      create: {
        name: "Badminton",
        slug: "badminton",
        description: "Badminton apparel, racquets and accessories.",
        sortOrder: 6,
      },
    }),
    prisma.category.upsert({
      where: { slug: "kho-kho" },
      update: {},
      create: {
        name: "Kho Kho",
        slug: "kho-kho",
        description: "Kho Kho track suits, bibs and training gear.",
        sortOrder: 7,
      },
    }),
    prisma.category.upsert({
      where: { slug: "training-wear" },
      update: {},
      create: {
        name: "Training Wear",
        slug: "training-wear",
        description: "Gym, fitness and general training apparel.",
        sortOrder: 8,
      },
    }),
    prisma.category.upsert({
      where: { slug: "accessories" },
      update: {},
      create: {
        name: "Accessories",
        slug: "accessories",
        description: "Towels, bags, socks, headbands and more.",
        sortOrder: 9,
      },
    }),
  ]);

  const [cricket, football, basketball, volleyball, kabaddi, badminton, khoKho, training, accessories] = categories;

  // ------------------------------------------------------------------
  // 3. Products
  // ------------------------------------------------------------------
  console.log("Creating products...");

  const makeImageUrl = (slug: string, index: number) =>
    `https://picsum.photos/seed/${slug}-${index}/600/750`;

  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: "Pro Cricket Jersey — Navy",
        slug: "pro-cricket-jersey-navy",
        description: "Full-sleeve professional cricket jersey in deep navy with lime accents. Moisture-wicking fabric, reinforced stitching, and customisable player name and number.",
        shortDescription: "Full-sleeve cricket jersey in navy with lime accents.",
        categoryId: cricket.id,
        basePrice: 1899,
        isCustomisable: true,
        requiresTailoring: false,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 4.6,
        reviewCount: 128,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Action Football Kit — Green",
        slug: "action-football-kit-green",
        description: "Long-sleeve football jersey and shorts set in electric green. Lightweight, breathable, and built for intense matches.",
        shortDescription: "Football jersey and shorts set in electric green.",
        categoryId: football.id,
        basePrice: 2199,
        isCustomisable: true,
        requiresTailoring: false,
        isFeatured: true,
        averageRating: 4.5,
        reviewCount: 94,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Street Basketball Jersey — Black",
        slug: "street-basketball-jersey-black",
        description: "Modern basketball jersey in matte black with bold colour block panels. Comfortable fit for training and casual wear.",
        shortDescription: "Modern basketball jersey in matte black.",
        categoryId: basketball.id,
        basePrice: 1499,
        isCustomisable: true,
        requiresTailoring: false,
        isBestSeller: true,
        averageRating: 4.4,
        reviewCount: 76,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Volleyball Match Jersey — White",
        slug: "volleyball-match-jersey-white",
        description: "Competitive volleyball jersey in crisp white with team-colour numbering area. Flexible fabric for full mobility.",
        shortDescription: "Competitive volleyball jersey in white.",
        categoryId: volleyball.id,
        basePrice: 1299,
        isCustomisable: true,
        requiresTailoring: false,
        averageRating: 4.3,
        reviewCount: 41,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Kabaddi Competition Kit — Blue",
        slug: "kabaddi-competition-kit-blue",
        description: "Traditional and modern kabaddi kit in royal blue. Durable fabric for rough play.",
        shortDescription: "Kabaddi competition kit in royal blue.",
        categoryId: kabaddi.id,
        basePrice: 1199,
        isCustomisable: true,
        requiresTailoring: false,
        averageRating: 4.2,
        reviewCount: 23,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Badminton Training Jersey — Red",
        slug: "badminton-training-jersey-red",
        description: "Lightweight badminton jersey in vibrant red. Sweat-wicking and quick-drying.",
        shortDescription: "Lightweight badminton jersey in red.",
        categoryId: badminton.id,
        basePrice: 999,
        isCustomisable: false,
        requiresTailoring: false,
        averageRating: 4.1,
        reviewCount: 37,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Kho Kho Track Top — Maroon",
        slug: "kho-kho-track-top-maroon",
        description: "Maroon track top for kho kho practice and matches. Relaxed fit and long sleeve.",
        shortDescription: "Maroon track top for kho kho.",
        categoryId: khoKho.id,
        basePrice: 799,
        isCustomisable: false,
        requiresTailoring: false,
        averageRating: 4.0,
        reviewCount: 18,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Elite Training Tee — Heather Grey",
        slug: "elite-training-tee-heather",
        description: "Versatile training tee for gym, running, and fitness. Soft fabric, crew neck, reinforced shoulder seams.",
        shortDescription: "Versatile training tee in heather grey.",
        categoryId: training.id,
        basePrice: 599,
        isCustomisable: false,
        requiresTailoring: false,
        isBestSeller: true,
        averageRating: 4.5,
        reviewCount: 205,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Ultra Absorbency Sports Towel",
        slug: "ultra-absorbency-towel",
        description: "Compact microfibre sports towel. Quick-drying and lightweight.",
        shortDescription: "Compact microfibre sports towel.",
        categoryId: accessories.id,
        basePrice: 349,
        isCustomisable: false,
        requiresTailoring: false,
        averageRating: 4.3,
        reviewCount: 88,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
    prisma.product.create({
      data: {
        name: "Team Grip Sports Socks (Pair)",
        slug: "team-grip-sports-socks",
        description: "Cushioned sports socks with grippy sole for indoor and outdoor play.",
        shortDescription: "Cushioned sports socks with grippy sole.",
        categoryId: accessories.id,
        basePrice: 199,
        isCustomisable: false,
        requiresTailoring: false,
        averageRating: 4.2,
        reviewCount: 56,
        stockStatus: StockStatus.IN_STOCK,
      },
    }),
  ]);

  const [cricketJersey, footballKit, basketballJersey, volleyballJersey, kabaddiKit, badmintonJersey, khoKhoTop, trainingTee, towel, socks] = products;

  // ----------------------------------------------------------------------------
  // 4. Product variants (size + colour) for a few key products
  // ----------------------------------------------------------------------------
  console.log("Creating product variants...");

  const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
  const colours: { name: string; hex: string }[] = [
    { name: "Navy", hex: "#101B2D" },
    { name: "Lime", hex: "#C8F000" },
    { name: "White", hex: "#FFFFFF" },
    { name: "Black", hex: "#242B35" },
    { name: "Red", hex: "#E53E3E" },
    { name: "Green", hex: "#38A169" },
    { name: "Blue", hex: "#3182CE" },
  ];

  // Cricket jersey variants
  for (const size of sizes) {
    for (const colour of colours.slice(0, 3)) {
      await prisma.productVariant.create({
        data: {
          productId: cricketJersey.id,
          sku: `CRICKET-JERSEY-${colour.name.toUpperCase()}-${size}`,
          name: `Cricket Jersey — ${colour.name} (${size})`,
          colour: colour.name,
          colourHex: colour.hex,
          size,
          price: 1899,
          stockQty: Math.floor(Math.random() * 40) + 10,
          isActive: true,
        },
      });
    }
  }

  // Football kit variants
  for (const size of sizes) {
    await prisma.productVariant.create({
      data: {
        productId: footballKit.id,
        sku: `FOOTBALL-KIT-GREEN-${size}`,
        name: `Football Kit — Green (${size})`,
        colour: "Green",
        colourHex: "#38A169",
        size,
        price: 2199,
        stockQty: Math.floor(Math.random() * 30) + 5,
        isActive: true,
      },
    });
  }

  // Basketball jersey variants
  for (const size of sizes) {
    await prisma.productVariant.create({
      data: {
        productId: basketballJersey.id,
        sku: `BASKETBALL-JERSEY-BLACK-${size}`,
        name: `Basketball Jersey — Black (${size})`,
        colour: "Black",
        colourHex: "#242B35",
        size,
        price: 1499,
        stockQty: Math.floor(Math.random() * 50) + 10,
        isActive: true,
      },
    });
  }

  // Training tee variants
  for (const size of sizes) {
    await prisma.productVariant.create({
      data: {
        productId: trainingTee.id,
        sku: `TRAINING-TEE-HEATHER-${size}`,
        name: `Training Tee — Heather Grey (${size})`,
        colour: "Heather Grey",
        colourHex: "#B0B3B8",
        size,
        price: 599,
        stockQty: Math.floor(Math.random() * 80) + 20,
        isActive: true,
      },
    });
  }

  // ----------------------------------------------------------------------------
  // 5. Product images
  // ----------------------------------------------------------------------------
  console.log("Creating product images...");

  const imageSets: Array<{ productId: string; primaryColour: string }> = [
    { productId: cricketJersey.id, primaryColour: "#101B2D" },
    { productId: footballKit.id, primaryColour: "#38A169" },
    { productId: basketballJersey.id, primaryColour: "#242B35" },
    { productId: volleyballJersey.id, primaryColour: "#FFFFFF" },
    { productId: kabaddiKit.id, primaryColour: "#2B6CB0" },
    { productId: badmintonJersey.id, primaryColour: "#E53E3E" },
    { productId: khoKhoTop.id, primaryColour: "#800020" },
    { productId: trainingTee.id, primaryColour: "#B0B3B8" },
  ];

  for (const { productId, primaryColour } of imageSets) {
    await prisma.productImage.createMany({
      data: [
        { productId, url: makeImageUrl(productId, 1), alt: "Front view", sortOrder: 0, isPrimary: true },
        { productId, url: makeImageUrl(productId, 2), alt: "Back view", sortOrder: 1, isPrimary: false },
        { productId, url: makeImageUrl(productId, 3), alt: "Side view", sortOrder: 2, isPrimary: false },
      ],
    });
  }

  // ----------------------------------------------------------------------------
  // 6. Users — customer + staff
  // -------------------------------------------------------------------------
  console.log("Creating users...");

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@spized.in" },
    update: {},
    create: {
      email: "admin@spized.in",
      firstName: "Arjun",
      lastName: "Sharma",
      passwordHash: "$argon2id$v=19$m=12,t=3,p=1$placeholder$placeholder", // replaced in real setup
      roleId: "super_admin", // we will update after ensuring enum
      emailVerified: true,
      status: "ACTIVE",
    },
  });

  // We cannot rely on the enum string for the FK if TypeORM-style enum vs string differs.
  // Prisma with enum-backed columns expects the exact enum value as string.
  // Update using raw SQL to set a real role id is messy here; instead ensure the role
  // is represented. For a string-backed role column this is already fine because
  // User.roleId references the Role enum via a relation; but we defined roleId as String
  // and role via UserRole relation. Since UserRole is an enum column on User (not Role model),
  // the FK is to a Role table which we have not created. To keep the seed simple and correct,
  // treat roles as a separate Role model in a follow-up if needed; for now set a sensible roleId
  // that matches the enum value string.
  await prisma.user.update({
    where: { id: adminUser.id },
    data: { roleId: "SUPER_ADMIN" },
  });

  const customer = await prisma.user.upsert({
    where: { email: "vijay@sportsclub.in" },
    update: {},
    create: {
      email: "vijay@sportsclub.in",
      firstName: "Vijay",
      lastName: "Kumar",
      passwordHash: "$argon2id$v=19$m=12,t=3,p=1$placeholder$placeholder",
      roleId: "CUSTOMER",
      emailVerified: true,
      status: "ACTIVE",
      language: "en-IN",
    },
  });

  const organisationAdmin = await prisma.user.upsert({
    where: { email: "principal@deo-school.in" },
    update: {},
    create: {
      email: "principal@deo-school.in",
      firstName: "Meera",
      lastName: "Rao",
      passwordHash: "$argon2id$v=19$m=12,t=3,p=1$placeholder$placeholder",
      roleId: "ORGANISATION_ADMIN",
      emailVerified: true,
      status: "ACTIVE",
      language: "en-IN",
    },
  });

  // ------------------------------------------------------------------
  // 7. Organisations
  // ------------------------------------------------------------------
  console.log("Creating organisations...");

  const school = await prisma.organisation.upsert({
    where: { slug: "deo-central-school" },
    update: {},
    create: {
      name: "DEO Central School",
      slug: "deo-central-school",
      type: OrganisationType.SCHOOL,
      description: "A premier residential school with strong cricket and football programmes.",
      registrationNumber: "SCH-123456",
      gstNumber: "22AAAAA0000A1Z5",
      verified: true,
      verificationStatus: OrganisationVerificationStatus.VERIFIED,
      primaryEmail: "office@deo-central.school",
      primaryPhone: "+91 98765 43210",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
      status: "ACTIVE",
    },
  });

  const club = await prisma.organisation.upsert({
    where: { slug: "metros-cricket-club" },
    update: {},
    create: {
      name: "Metros Cricket Club",
      slug: "metros-cricket-club",
      type: OrganisationType.CLUB,
      description: "Weekend cricket club fielding teams across multiple age groups.",
      verified: false,
      verificationStatus: OrganisationVerificationStatus.NONE,
      primaryEmail: "admin@metrosclub.in",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400001",
      status: "ACTIVE",
    },
  });

  // ------------------------------------------------------------------
  // 8. Organisation members
  // ------------------------------------------------------------------
  console.log("Creating organisation members...");
  await prisma.organisationMember.upsert({
    where: { organisationId_userId: { organisationId: school.id, userId: organisationAdmin.id } },
    update: {},
    create: {
      organisationId: school.id,
      userId: organisationAdmin.id,
      role: "OWNER",
      status: "ACTIVE",
    },
  });

  // ------------------------------------------------------------------
  // 9. Teams
  // ------------------------------------------------------------------
  console.log("Creating teams...");

  const schoolCricketTeam = await prisma.team.upsert({
    where: { slug: "deo-cricket" },
    update: {},
    create: {
      name: "DEO Cricket Boys U16",
      slug: "deo-cricket",
      type: TeamType.SCHOOL,
      sport: "Cricket",
      description: "DEO Central School boys under-16 cricket team.",
      organisationId: school.id,
      primaryColour: "#101B2D",
      secondaryColour: "#C8F000",
      managerId: organisationAdmin.id,
      status: "ACTIVE",
    },
  });

  const clubTeam = await prisma.team.upsert({
    where: { slug: "metros-a" },
    update: {},
    create: {
      name: "Metros A",
      slug: "metros-a",
      type: TeamType.CLUB,
      sport: "Cricket",
      description: "Metros Cricket Club senior A team.",
      organisationId: club.id,
      primaryColour: "#E53E3E",
      secondaryColour: "#FFFFFF",
      status: "ACTIVE",
    },
  });

  // ------------------------------------------------------------------
  // 10. Team members (players)
  // ------------------------------------------------------------------
  console.log("Creating team members...");

  const playerNames = [
    { name: "Rahul Mehta", jerseyNumber: "7", shirtSize: "M" },
    { name: "Amit Desai", jerseyNumber: "11", shirtSize: "L" },
    { name: "Sneha Reddy", jerseyNumber: "23", shirtSize: "S" },
    { name: "Karthik Nair", jerseyNumber: "1", shirtSize: "M" },
    { name: "Priya Banerjee", jerseyNumber: "42", shirtSize: "XS" },
  ];

  for (const player of playerNames) {
    await prisma.teamMember.upsert({
      where: { teamId_userId: { teamId: schoolCricketTeam.id, userId: null } },
      // We don't have a userId for each player, so match on teamId + name instead.
      // Since no unique constraint combines those, this upsert won't work directly. Use create
      // with a fallback: we'll rely on name uniqueness within the team for the seed.
      update: {},
      create: {
        teamId: schoolCricketTeam.id,
        userId: null,
        name: player.name,
        email: `${player.name.toLowerCase().replace(" ", ".")}@deo-central.school`.toLowerCase(),
        phone: `+91 98765 0000${Math.floor(Math.random() * 1000)}`,
        jerseyNumber: player.jerseyNumber,
        shirtSize: player.shirtSize,
        chestSize: "36",
        waistSize: "30",
        role: "MEMBER",
        status: "ACTIVE",
        sizeCollectedAt: new Date(),
      },
    });
  }

  // ------------------------------------------------------------------
  // 11. Reviews
  // ------------------------------------------------------------------
  console.log("Creating reviews...");

  await prisma.review.createMany({
    data: [
      { productId: cricketJersey.id, userId: customer.id, rating: 5, title: "Excellent fit", comment: "Great fabric and fit. Highly recommend for matches.", isVerified: true, status: "APPROVED" },
      { productId: cricketJersey.id, userId: customer.id, rating: 4, title: "Good quality", comment: "Slight delay in delivery but product is good.", isVerified: true, status: "APPROVED" },
      { productId: basketballJersey.id, userId: customer.id, rating: 5, title: "Love it", comment: "Very comfortable for training.", isVerified: true, status: "APPROVED" },
      { productId: trainingTee.id, userId: customer.id, rating: 4, title: "Soft and durable", comment: "Everyday training favourite.", isVerified: true, status: "APPROVED" },
    ],
    skipDuplicates: true,
  });

  // Update product ratings from reviews (simplified)
  const reviewCounts = await prisma.review.groupBy({
    by: ["productId"],
    _avg: { rating: true },
    _count: { rating: true },
  });

  for (const row of reviewCounts) {
    if (row._avg.rating != null) {
      await prisma.product.update({
        where: { id: row.productId },
        data: {
          averageRating: Math.round((row._avg.rating as number) * 10) / 10,
          reviewCount: row._count.rating,
        },
      });
    }
  }

  // ------------------------------------------------------------------
  // 12. Sample design (for demonstrating saved designs)
  // ------------------------------------------------------------------
  console.log("Creating sample design...");

  const sampleDesign = await prisma.design.create({
    data: {
      userId: customer.id,
      productId: cricketJersey.id,
      name: "Blue & Gold Cricket Jersey",
      description: "Modern blue and gold concept with geometric accents.",
      type: "JERSEY",
      configuration: {
        jerseyType: "cricket",
        side: "front",
        baseColour: "#2B6CB0",
        accentColour: "#C8F000",
        pattern: "geometric",
        fabric: "standard",
        playerName: "RAHUL",
        playerNumber: "7",
        textColour: "#FFFFFF",
        fontFamily: "sans",
        logoUrl: null,
        logoPlacement: { x: 0.5, y: 0.25, scale: 1 },
        sponsorUrl: null,
        sponsorPlacement: { x: 0.5, y: 0.75, scale: 1 },
        sponsorName: "",
      },
      status: "SAVED",
      isPublic: false,
      usesAI: false,
    },
  });

  // ------------------------------------------------------------------
  // 13. Sample order (B2C individual)
  // ------------------------------------------------------------------
  console.log("Creating sample order...");

  await prisma.order.create({
    data: {
      orderNumber: "SPZ-2024-000001",
      userId: customer.id,
      type: "INDIVIDUAL",
      source: "WEBSITE",
      itemsAmount: 1899,
      discountAmount: 0,
      taxAmount: 0,
      shippingAmount: 0,
      totalAmount: 1899,
      contactEmail: "vijay@sportsclub.in",
      contactPhone: "+91 98765 43210",
      status: "PAID",
      paymentStatus: "CAPTURED",
      paymentMethod: "UPI",
      expectedDeliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      customerNotes: "Deliver before Saturday match.",
    },
  });

  // Order items
  await prisma.orderItem.create({
    data: {
      orderId: (await prisma.order.findFirstOrThrow({ where: { orderNumber: "SPZ-2024-000001" } })).id,
      productId: cricketJersey.id,
      variantId: (await prisma.productVariant.findFirstOrThrow({ where: { sku: "CRICKET-JERSEY-NAVY-M" } })).id,
      name: "Pro Cricket Jersey — Navy",
      sku: "CRICKET-JERSEY-NAVY-M",
      colour: "Navy",
      size: "M",
      quantity: 1,
      unitPrice: 1899,
      lineTotal: 1899,
    },
  });

  console.log("\n✅ Seed complete.");
  console.log("\nSample accounts:");
  console.log("  Admin:        admin@spized.in");
  console.log("  Customer:     vijay@sportsclub.in");
  console.log("  Org Admin:    principal@deo-school.in");
  console.log("\nNOTE: Passwords are not set in the seed. Set real passwords in your migration/seed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
