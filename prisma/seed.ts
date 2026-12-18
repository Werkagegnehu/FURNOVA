try {
  process.loadEnvFile?.();
} catch {
  // Ignore if .env is not present and env vars are provided directly
}

import { PrismaClient, RoomType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_STORE_CONFIG } from "../src/lib/store-settings";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FURNOVA PostgreSQL database...");

  // 1. Store Settings
  await prisma.storeSetting.upsert({
    where: { key: "general" },
    create: { key: "general", value: DEFAULT_STORE_CONFIG as object },
    update: {},
  });

  // 2. Users (Admin + Collector Accounts)
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@furnova.com"
  ).toLowerCase();
  const adminPass = process.env.SEED_ADMIN_PASSWORD || "FurnovaAdmin!2026";
  const adminHash = await bcrypt.hash(adminPass, 12);
  const customerHash = await bcrypt.hash("Collector!2026", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      name: "Abebe Atelier Director",
      email: adminEmail,
      phone: "+251911840210",
      passwordHash: adminHash,
      role: "ADMIN",
      preferredCurrency: "ETB",
      emailVerifiedAt: new Date(),
      accounts: {
        create: {
          provider: "credentials",
          providerAccountId: adminEmail,
          type: "credentials",
        },
      },
      wishlist: { create: {} },
    },
    update: {},
  });

  const selamUser = await prisma.user.upsert({
    where: { email: "selam@furnova.com" },
    create: {
      name: "Selamawit Tadesse",
      email: "selam@furnova.com",
      phone: "+251911245890",
      passwordHash: customerHash,
      role: "CUSTOMER",
      preferredCurrency: "ETB",
      emailVerifiedAt: new Date(),
      accounts: {
        create: {
          provider: "credentials",
          providerAccountId: "selam@furnova.com",
          type: "credentials",
        },
      },
      wishlist: { create: {} },
      addresses: {
        create: {
          label: "Bole Residence",
          fullName: "Selamawit Tadesse",
          phone: "+251911245890",
          country: "Ethiopia",
          region: "Addis Ababa",
          city: "Addis Ababa",
          subCity: "Bole",
          streetAddress: "Cameroon Street, Woreda 03, Residence 14B",
          isDefault: true,
        },
      },
    },
    update: {},
  });

  const dawitUser = await prisma.user.upsert({
    where: { email: "dawit@furnova.com" },
    create: {
      name: "Dawit Mekonnen",
      email: "dawit@furnova.com",
      phone: "+251922773104",
      passwordHash: customerHash,
      role: "CUSTOMER",
      preferredCurrency: "USD",
      emailVerifiedAt: new Date(),
      accounts: {
        create: {
          provider: "credentials",
          providerAccountId: "dawit@furnova.com",
          type: "credentials",
        },
      },
      wishlist: { create: {} },
    },
    update: {},
  });

  // 3. All 8 Categories
  const categorySpecs = [
    {
      name: "Sofas",
      slug: "sofas",
      description:
        "Curved bouclé silhouettes and architectural linen sectionals on solid hardwood plinths.",
      imageUrl: "/images/cat-sofas.jpg",
      sortOrder: 1,
    },
    {
      name: "Beds",
      slug: "beds",
      description:
        "Low-profile European oak platform frames paired with Belgian linen headboards.",
      imageUrl: "/images/cat-beds.jpg",
      sortOrder: 2,
    },
    {
      name: "Chairs",
      slug: "chairs",
      description:
        "Sculpted walnut armchairs and hand-woven paper-cord dining seating.",
      imageUrl: "/images/cat-chairs.jpg",
      sortOrder: 3,
    },
    {
      name: "Tables",
      slug: "tables",
      description:
        "Chamfered solid oak dining tables and honed travertine coffee plinths.",
      imageUrl: "/images/prod-table-sheba.jpg",
      sortOrder: 4,
    },
    {
      name: "Wardrobes",
      slug: "wardrobes",
      description:
        "Fluted solid oak armoires with quiet soft-close bronze hardware.",
      imageUrl: "/images/cat-wardrobes.jpg",
      sortOrder: 5,
    },
    {
      name: "Lighting",
      slug: "lighting",
      description:
        "Translucent alabaster dome pendants and sculpted travertine lamps.",
      imageUrl: "/images/cat-lighting.jpg",
      sortOrder: 6,
    },
    {
      name: "Storage",
      slug: "storage",
      description:
        "Slatted architectural credenzas and modular media consoles.",
      imageUrl: "/images/cat-storage.jpg",
      sortOrder: 7,
    },
    {
      name: "Office Furniture",
      slug: "office-furniture",
      description:
        "Ergonomic wool-and-oak studio chairs and serene writing desks.",
      imageUrl: "/images/prod-office-chair.jpg",
      sortOrder: 8,
    },
  ];

  const categoriesBySlug = new Map<string, string>();
  for (const cat of categorySpecs) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: { ...cat, isFeatured: true },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
      },
    });
    categoriesBySlug.set(cat.slug, record.id);
  }

  // 4. Seed 12 Authentic Furniture Products
  const productSeeds: Array<{
    name: string;
    slug: string;
    sku: string;
    categorySlug: string;
    room: RoomType;
    collectionTag: string;
    shortDescription: string;
    description: string;
    priceETB: number;
    compareAtPriceETB?: number;
    priceUSD: number;
    compareAtPriceUSD?: number;
    materials: string[];
    dimensions: {
      widthCm: number;
      depthCm: number;
      heightCm: number;
      weightKg: number;
      summary: string;
    };
    specifications: Record<string, string>;
    deliveryInfo: string;
    leadTimeDays: number;
    stockQuantity: number;
    badge?: string;
    isFeatured: boolean;
    isNewArrival: boolean;
    isBestSeller: boolean;
    images: Array<{ url: string; altText: string; isPrimary?: boolean }>;
    variants: Array<{
      name: string;
      colorName: string;
      colorHex: string;
      material: string;
      sku: string;
      priceDeltaETB: number;
      priceDeltaUSD: number;
      stockQuantity: number;
      imageUrl?: string;
      isDefault?: boolean;
    }>;
  }> = [
    {
      name: "Oslo Curved Bouclé Sofa",
      slug: "oslo-curved-boucle-sofa",
      sku: "FNV-SOF-101",
      categorySlug: "sofas",
      room: "LIVING_ROOM",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Organic curved 3-seater wrapped in Belgian ivory bouclé over a solid European oak plinth.",
      description:
        "Hand-upholstered in high-rub 100,000 Martindale Belgian bouclé wool, the Oslo Sofa balances gentle architectural curvature with multi-density feather-wrapped cushions and a kiln-dried solid European oak recessed base.",
      priceETB: 138000,
      compareAtPriceETB: 156000,
      priceUSD: 1080,
      compareAtPriceUSD: 1220,
      materials: ["Belgian Bouclé", "Solid European Oak", "High-Resilience Foam"],
      dimensions: {
        widthCm: 234,
        depthCm: 98,
        heightCm: 76,
        weightKg: 74,
        summary: "234 × 98 × 76 cm",
      },
      specifications: {
        "Seating Capacity": "3–4 Adults",
        "Upholstery Weight": "680 g/m² Belgian Bouclé",
        "Plinth Timber": "FSC Kiln-Dried European Oak",
        "Seat Height": "42 cm",
      },
      deliveryInfo:
        "Complimentary white-glove delivery and placement in Addis Ababa (3–4 business days); insured regional & export crating available.",
      leadTimeDays: 4,
      stockQuantity: 9,
      badge: "BEST SELLER",
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        {
          url: "/images/prod-sofa-oslo.jpg",
          altText: "Oslo Curved Bouclé Sofa studio profile",
          isPrimary: true,
        },
        {
          url: "/images/hero-living.jpg",
          altText: "Oslo Sofa styled inside sunlit living room",
        },
        {
          url: "/images/cat-sofas.jpg",
          altText: "Oslo Sofa detail view",
        },
      ],
      variants: [
        {
          name: "Warm Ivory Bouclé / Natural Oak",
          colorName: "Warm Ivory",
          colorHex: "#F8F6F1",
          material: "Belgian Bouclé & Solid Oak",
          sku: "FNV-SOF-101-IVR",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 6,
          imageUrl: "/images/prod-sofa-oslo.jpg",
          isDefault: true,
        },
        {
          name: "Oatmeal Linen / Smoked Oak",
          colorName: "Oatmeal",
          colorHex: "#EFE9DE",
          material: "Belgian Linen & Smoked Oak",
          sku: "FNV-SOF-101-OAT",
          priceDeltaETB: 6000,
          priceDeltaUSD: 45,
          stockQuantity: 3,
          imageUrl: "/images/cat-sofas.jpg",
        },
      ],
    },
    {
      name: "Addis Modular Linen Sectional",
      slug: "addis-modular-linen-sectional",
      sku: "FNV-SOF-102",
      categorySlug: "sofas",
      room: "LIVING_ROOM",
      collectionTag: "Addis Atelier",
      shortDescription:
        "Generous L-shaped modular lounge upholstered in breathable stone-washed oatmeal linen.",
      description:
        "Crafted for expansive modern living rooms, the Addis Sectional features deep feather-down cushions, removable slipcovers, and concealed interlocking timber brackets that adapt effortlessly to corner or peninsula configurations.",
      priceETB: 194000,
      compareAtPriceETB: 218000,
      priceUSD: 1515,
      compareAtPriceUSD: 1700,
      materials: ["Belgian Linen", "Charcoal Ash Plinth", "Feather Down"],
      dimensions: {
        widthCm: 310,
        depthCm: 175,
        heightCm: 74,
        weightKg: 112,
        summary: "310 × 175 × 74 cm",
      },
      specifications: {
        Configuration: "4-Module Corner Sectional",
        Cover: "Removable Dry-Cleanable Belgian Linen",
        Base: "Ebonized Solid Ash Plinth",
      },
      deliveryInfo:
        "Includes white-glove modular assembly across Addis Ababa and crated freight nationwide.",
      leadTimeDays: 5,
      stockQuantity: 4,
      badge: "NEW",
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        {
          url: "/images/prod-sofa-addis.jpg",
          altText: "Addis Modular Linen Sectional studio view",
          isPrimary: true,
        },
        {
          url: "/images/hero-living.jpg",
          altText: "Addis Modular living room inspiration",
        },
      ],
      variants: [
        {
          name: "Oatmeal Linen / Charcoal Plinth",
          colorName: "Oatmeal",
          colorHex: "#E3DCD0",
          material: "Stone-Washed Belgian Linen",
          sku: "FNV-SOF-102-OAT",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 4,
          imageUrl: "/images/prod-sofa-addis.jpg",
          isDefault: true,
        },
      ],
    },
    {
      name: "Sorensen Gallery 3-Seater Sofa",
      slug: "sorensen-gallery-sofa",
      sku: "FNV-SOF-103",
      categorySlug: "sofas",
      room: "LIVING_ROOM",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Tailored rectilinear silhouette raised on sculpted solid European oak legs.",
      description:
        "Architectural restraint defines the Sorensen 3-Seater. Suspended slightly above the floor on turned oak legs, it offers crisp tailored piping and supportive ergonomic depth for conversation-ready spaces.",
      priceETB: 118000,
      priceUSD: 920,
      materials: ["Warm Ivory Wool", "Solid European Oak"],
      dimensions: {
        widthCm: 215,
        depthCm: 90,
        heightCm: 79,
        weightKg: 62,
        summary: "215 × 90 × 79 cm",
      },
      specifications: {
        "Leg Clearance": "17 cm (robot-vacuum friendly)",
        Joinery: "Kiln-dried beech internal frame",
      },
      deliveryInfo:
        "Ready to dispatch in 3 business days within Addis Ababa.",
      leadTimeDays: 3,
      stockQuantity: 11,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        {
          url: "/images/cat-sofas.jpg",
          altText: "Sorensen Gallery 3-Seater Sofa",
          isPrimary: true,
        },
        {
          url: "/images/prod-sofa-oslo.jpg",
          altText: "Sorensen fabric texture",
        },
      ],
      variants: [
        {
          name: "Ivory Wool / Natural Oak",
          colorName: "Warm Ivory",
          colorHex: "#F8F6F1",
          material: "Wool Bouclé & Oak",
          sku: "FNV-SOF-103-IVR",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 11,
          isDefault: true,
        },
      ],
    },
    {
      name: "Entoto Upholstered Oak Platform Bed",
      slug: "entoto-oak-platform-bed",
      sku: "FNV-BED-201",
      categorySlug: "beds",
      room: "BEDROOM",
      collectionTag: "Addis Atelier",
      shortDescription:
        "King-size solid European oak platform bed with cushioned cream bouclé headboard.",
      description:
        "Inspired by quiet mornings overlooking the Entoto hills, this architectural platform bed combines chamfered oak rails with an enveloping bouclé-upholstered backrest and silent slatted suspension.",
      priceETB: 124000,
      compareAtPriceETB: 139000,
      priceUSD: 970,
      compareAtPriceUSD: 1085,
      materials: ["Solid European Oak", "Belgian Bouclé"],
      dimensions: {
        widthCm: 196,
        depthCm: 218,
        heightCm: 102,
        weightKg: 88,
        summary: "196 × 218 × 102 cm (King)",
      },
      specifications: {
        "Mattress Size": "180 × 200 cm (King)",
        "Slats System": "Sprung Beech Acoustic Slats",
        Finish: "Matte Natural Plant Oil",
      },
      deliveryInfo:
        "White-glove bedroom installation and structural leveling included in Addis Ababa.",
      leadTimeDays: 5,
      stockQuantity: 7,
      badge: "BEST SELLER",
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        {
          url: "/images/prod-bed-entoto.jpg",
          altText: "Entoto Upholstered Oak Platform Bed",
          isPrimary: true,
        },
        {
          url: "/images/cat-beds.jpg",
          altText: "Entoto Platform Bed styled in minimal bedroom",
        },
      ],
      variants: [
        {
          name: "Natural Oak / Cream Bouclé",
          colorName: "Warm Ivory",
          colorHex: "#F8F6F1",
          material: "Solid Oak & Bouclé",
          sku: "FNV-BED-201-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 7,
          isDefault: true,
        },
      ],
    },
    {
      name: "Solene Belgian Linen Timber Bed",
      slug: "solene-linen-timber-bed",
      sku: "FNV-BED-202",
      categorySlug: "beds",
      room: "BEDROOM",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Low-slung solid oak frame crafted with traditional finger-jointed corners.",
      description:
        "Serene horizontal lines define the Solene Bed. Precision finger-joint corners showcase solid European oak end-grain while recessed legs create a subtle floating impression.",
      priceETB: 109000,
      priceUSD: 850,
      materials: ["Solid European Oak", "Natural Linen"],
      dimensions: {
        widthCm: 176,
        depthCm: 214,
        heightCm: 92,
        weightKg: 78,
        summary: "176 × 214 × 92 cm (Queen)",
      },
      specifications: {
        "Mattress Size": "160 × 200 cm (Queen)",
        Joinery: "Exposed Box Finger-Joints",
      },
      deliveryInfo:
        "Delivered and assembled within 4–6 business days.",
      leadTimeDays: 5,
      stockQuantity: 5,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        {
          url: "/images/cat-beds.jpg",
          altText: "Solene Belgian Linen Timber Bed",
          isPrimary: true,
        },
        {
          url: "/images/prod-bed-entoto.jpg",
          altText: "Solene Platform detail",
        },
      ],
      variants: [
        {
          name: "Natural Oak",
          colorName: "Natural Oak",
          colorHex: "#A77B52",
          material: "Solid European Oak",
          sku: "FNV-BED-202-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 5,
          isDefault: true,
        },
      ],
    },
    {
      name: "Abeba Sculpted Walnut Lounge Chair",
      slug: "abeba-walnut-lounge-chair",
      sku: "FNV-CHR-301",
      categorySlug: "chairs",
      room: "LIVING_ROOM",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Hand-carved walnut frame paired with deep cream wool bouclé cushions.",
      description:
        "Carved by master woodworkers from solid American walnut, the Abeba Lounge Chair features sweeping organic armrests that feel silky to the touch and cradle generous bouclé cushions.",
      priceETB: 54500,
      compareAtPriceETB: 62000,
      priceUSD: 425,
      compareAtPriceUSD: 485,
      materials: ["Solid American Walnut", "Belgian Bouclé"],
      dimensions: {
        widthCm: 74,
        depthCm: 80,
        heightCm: 77,
        weightKg: 19,
        summary: "74 × 80 × 77 cm",
      },
      specifications: {
        "Frame Wood": "Oiled Solid American Walnut",
        "Arm Height": "58 cm",
      },
      deliveryInfo: "Ships fully assembled in protective crating.",
      leadTimeDays: 3,
      stockQuantity: 12,
      badge: "DESIGNER PICK",
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        {
          url: "/images/cat-chairs.jpg",
          altText: "Abeba Sculpted Walnut Lounge Chair",
          isPrimary: true,
        },
        {
          url: "/images/promo-atelier.jpg",
          altText: "Abeba Chair in atelier studio",
        },
      ],
      variants: [
        {
          name: "Walnut / Cream Bouclé",
          colorName: "Natural Walnut",
          colorHex: "#A77B52",
          material: "Solid Walnut & Bouclé",
          sku: "FNV-CHR-301-WAL",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 8,
          isDefault: true,
        },
        {
          name: "Smoked Walnut / Charcoal",
          colorName: "Charcoal",
          colorHex: "#242424",
          material: "Smoked Walnut & Wool",
          sku: "FNV-CHR-301-CHR",
          priceDeltaETB: 2500,
          priceDeltaUSD: 20,
          stockQuantity: 4,
        },
      ],
    },
    {
      name: "Lule Woven Paper-Cord Dining Chair",
      slug: "lule-woven-dining-chair",
      sku: "FNV-CHR-302",
      categorySlug: "chairs",
      room: "DINING",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Steam-bent solid oak dining chair with hand-woven natural Danish paper cord seat.",
      description:
        "Weighing just 5.8 kg yet engineered for commercial durability, each Lule chair takes an artisan weaver 3 hours to lace using 130 meters of tightly twisted, soil-resistant paper cord.",
      priceETB: 26500,
      priceUSD: 210,
      materials: ["Solid European Oak", "Woven Paper Cord"],
      dimensions: {
        widthCm: 54,
        depthCm: 51,
        heightCm: 78,
        weightKg: 5.8,
        summary: "54 × 51 × 78 cm",
      },
      specifications: {
        "Seat Height": "45 cm",
        Backrest: "Steam-bent solid oak rail",
      },
      deliveryInfo: "Delivered fully assembled in protective pairs or singles.",
      leadTimeDays: 3,
      stockQuantity: 24,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        {
          url: "/images/prod-chair-lule.jpg",
          altText: "Lule Woven Paper-Cord Dining Chair",
          isPrimary: true,
        },
        {
          url: "/images/promo-atelier.jpg",
          altText: "Lule Dining Chair editorial context",
        },
      ],
      variants: [
        {
          name: "Natural Oak / Natural Cord",
          colorName: "Natural Oak",
          colorHex: "#A77B52",
          material: "Solid Oak & Paper Cord",
          sku: "FNV-CHR-302-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 24,
          isDefault: true,
        },
      ],
    },
    {
      name: "Sheba Chamfered Solid Oak Dining Table",
      slug: "sheba-solid-oak-dining-table",
      sku: "FNV-TBL-401",
      categorySlug: "tables",
      room: "DINING",
      collectionTag: "Addis Atelier",
      shortDescription:
        "8-seater oval-chamfered dining table crafted from continuous solid European white oak.",
      description:
        "Designed as the grounding centerpiece for family feasts and architectural dining spaces, the Sheba Table pairs a 38mm bullnose-chamfered solid oak top with softly tapered cylindrical pillar legs.",
      priceETB: 148000,
      compareAtPriceETB: 165000,
      priceUSD: 1155,
      compareAtPriceUSD: 1290,
      materials: ["Solid European Oak"],
      dimensions: {
        widthCm: 240,
        depthCm: 105,
        heightCm: 75,
        weightKg: 94,
        summary: "240 × 105 × 75 cm (Seats 8)",
      },
      specifications: {
        "Top Thickness": "38 mm Solid Stave Oak",
        Finish: "Matte Hardwax Oil (spill-resistant)",
        Seating: "Comfortably seats 8–10",
      },
      deliveryInfo:
        "White-glove assembly included across Addis Ababa; export crating available.",
      leadTimeDays: 5,
      stockQuantity: 6,
      badge: "BEST SELLER",
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        {
          url: "/images/prod-table-sheba.jpg",
          altText: "Sheba Chamfered Solid Oak Dining Table",
          isPrimary: true,
        },
        {
          url: "/images/promo-atelier.jpg",
          altText: "Sheba Dining collection craft",
        },
      ],
      variants: [
        {
          name: "Natural Oiled Oak",
          colorName: "Natural Oak",
          colorHex: "#A77B52",
          material: "Solid European White Oak",
          sku: "FNV-TBL-401-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 6,
          isDefault: true,
        },
      ],
    },
    {
      name: "Kora Fluted Oak Double Wardrobe",
      slug: "kora-fluted-oak-wardrobe",
      sku: "FNV-WRD-501",
      categorySlug: "wardrobes",
      room: "BEDROOM",
      collectionTag: "Nordic Autumn",
      shortDescription:
        "Architectural fluted-front solid oak armoire with brushed bronze hardware.",
      description:
        "Rhythmic vertical timber fluting lends subtle acoustic softness and tactile depth to the bedroom. Inside, adjustable solid oak shelving, soft-close linen drawers, and a full-width brass hanging rail organize your wardrobe effortlessly.",
      priceETB: 168000,
      priceUSD: 1310,
      materials: ["Solid European Oak", "Brushed Bronze"],
      dimensions: {
        widthCm: 160,
        depthCm: 62,
        heightCm: 215,
        weightKg: 135,
        summary: "160 × 62 × 215 cm",
      },
      specifications: {
        Hardware: "Blum Soft-Close Concealed Hinges",
        Interior: "Dual hanging rails + 4 modular shelves",
      },
      deliveryInfo:
        "Requires 2-person white-glove assembly included free in Addis Ababa.",
      leadTimeDays: 7,
      stockQuantity: 3,
      badge: "LIMITED",
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        {
          url: "/images/cat-wardrobes.jpg",
          altText: "Kora Fluted Oak Double Wardrobe",
          isPrimary: true,
        },
        {
          url: "/images/cat-beds.jpg",
          altText: "Bedroom pairing with Kora Wardrobe",
        },
      ],
      variants: [
        {
          name: "Fluted Natural Oak / Bronze",
          colorName: "Natural Oak",
          colorHex: "#A77B52",
          material: "Fluted Oak & Bronze",
          sku: "FNV-WRD-501-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 3,
          isDefault: true,
        },
      ],
    },
    {
      name: "Solis Honed Travertine Table Lamp",
      slug: "solis-travertine-table-lamp",
      sku: "FNV-LGT-601",
      categorySlug: "lighting",
      room: "LIGHTING_ACCENTS",
      collectionTag: "Sculptural Stone",
      shortDescription:
        "Monolithic Roman travertine cylinder base topped with a natural pleated linen shade.",
      description:
        "Turned from solid unsealed Roman travertine, every Solis lamp showcases organic mineral pores paired with a warm 2700K LED diffuser and woven silk-linen cord.",
      priceETB: 24500,
      compareAtPriceETB: 29000,
      priceUSD: 192,
      compareAtPriceUSD: 225,
      materials: ["Honed Travertine", "Natural Linen", "Brushed Brass"],
      dimensions: {
        widthCm: 34,
        depthCm: 34,
        heightCm: 52,
        weightKg: 7.4,
        summary: "34 × 34 × 52 cm",
      },
      specifications: {
        "Light Source": "E27 Warm Dimming 2700K LED Included",
        Voltage: "220V–240V (Ethiopia/EU) & Dual Compatible",
      },
      deliveryInfo: "Double-boxed foam-in-place parcel dispatch in 2 days.",
      leadTimeDays: 2,
      stockQuantity: 18,
      badge: "NEW",
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        {
          url: "/images/prod-lamp-solis.jpg",
          altText: "Solis Honed Travertine Table Lamp",
          isPrimary: true,
        },
        {
          url: "/images/cat-lighting.jpg",
          altText: "Solis and Halo lighting pairing",
        },
      ],
      variants: [
        {
          name: "Cream Travertine / Natural Linen",
          colorName: "Sandstone",
          colorHex: "#EFE9DE",
          material: "Honed Travertine & Linen",
          sku: "FNV-LGT-601-TRV",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 18,
          isDefault: true,
        },
      ],
    },
    {
      name: "Zuri Slatted Solid Oak Credenza",
      slug: "zuri-slatted-oak-credenza",
      sku: "FNV-STR-701",
      categorySlug: "storage",
      room: "LIVING_ROOM",
      collectionTag: "Addis Atelier",
      shortDescription:
        "Low-profile slatted sliding-door media sideboard in solid European white oak.",
      description:
        "Acoustic-friendly vertical timber slats conceal media hardware while allowing remote signals and ventilation to pass unobstructed. Built with precision glide tracks and rear cable pass-throughs.",
      priceETB: 96000,
      priceUSD: 750,
      materials: ["Solid European Oak"],
      dimensions: {
        widthCm: 200,
        depthCm: 46,
        heightCm: 58,
        weightKg: 64,
        summary: "200 × 46 × 58 cm",
      },
      specifications: {
        Doors: "3 Smooth-Glide Slatted Panels",
        "Cable Management": "Rear concealed ventilation channels",
      },
      deliveryInfo: "Delivered fully assembled within 4 business days.",
      leadTimeDays: 4,
      stockQuantity: 4,
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        {
          url: "/images/cat-storage.jpg",
          altText: "Zuri Slatted Solid Oak Credenza",
          isPrimary: true,
        },
        {
          url: "/images/promo-atelier.jpg",
          altText: "Zuri Credenza detail in showroom",
        },
      ],
      variants: [
        {
          name: "Natural European Oak",
          colorName: "Natural Oak",
          colorHex: "#A77B52",
          material: "Solid European Oak",
          sku: "FNV-STR-701-OAK",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 4,
          isDefault: true,
        },
      ],
    },
    {
      name: "Semien Architectural Wool & Oak Task Chair",
      slug: "semien-wool-oak-office-chair",
      sku: "FNV-OFC-801",
      categorySlug: "office-furniture",
      room: "OFFICE",
      collectionTag: "Quiet Study",
      shortDescription:
        "Ergonomic architectural studio chair pairing charcoal wool upholstery with bent solid oak armrests.",
      description:
        "Engineered to feel like bespoke residential seating while delivering all-day ergonomic posture support, pneumatic height adjustment, and smooth hardwood-safe casters.",
      priceETB: 62000,
      compareAtPriceETB: 69500,
      priceUSD: 485,
      compareAtPriceUSD: 540,
      materials: ["Charcoal Wool", "Solid European Oak", "Cast Aluminum"],
      dimensions: {
        widthCm: 66,
        depthCm: 64,
        heightCm: 88,
        weightKg: 17,
        summary: "66 × 64 × 88 cm",
      },
      specifications: {
        Adjustment: "Pneumatic Seat Height & Tilt Tension",
        Casters: "Floor-safe soft polyurethane casters",
      },
      deliveryInfo: "Ships ready for 2-minute tool-free cylinder assembly.",
      leadTimeDays: 3,
      stockQuantity: 10,
      badge: "NEW",
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        {
          url: "/images/prod-office-chair.jpg",
          altText: "Semien Architectural Wool & Oak Task Chair",
          isPrimary: true,
        },
        {
          url: "/images/promo-atelier.jpg",
          altText: "Study chair styling",
        },
      ],
      variants: [
        {
          name: "Charcoal Wool / Natural Oak",
          colorName: "Charcoal",
          colorHex: "#242424",
          material: "Charcoal Wool & Solid Oak",
          sku: "FNV-OFC-801-CHR",
          priceDeltaETB: 0,
          priceDeltaUSD: 0,
          stockQuantity: 10,
          isDefault: true,
        },
      ],
    },
  ];

  const productBySlug = new Map<string, string>();

  for (const item of productSeeds) {
    const categoryId = categoriesBySlug.get(item.categorySlug)!;
    const existing = await prisma.product.findUnique({
      where: { slug: item.slug },
    });
    if (existing) {
      productBySlug.set(item.slug, existing.id);
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        shortDescription: item.shortDescription,
        description: item.description,
        categoryId,
        room: item.room,
        collectionTag: item.collectionTag,
        priceETB: item.priceETB,
        compareAtPriceETB: item.compareAtPriceETB ?? null,
        priceUSD: item.priceUSD,
        compareAtPriceUSD: item.compareAtPriceUSD ?? null,
        materials: item.materials,
        dimensions: item.dimensions,
        specifications: item.specifications,
        deliveryInfo: item.deliveryInfo,
        leadTimeDays: item.leadTimeDays,
        stockQuantity: item.stockQuantity,
        lowStockThreshold: 5,
        badge: item.badge ?? null,
        isFeatured: item.isFeatured,
        isNewArrival: item.isNewArrival,
        isBestSeller: item.isBestSeller,
        isActive: true,
        images: {
          create: item.images.map((img, i) => ({
            url: img.url,
            altText: img.altText,
            sortOrder: i,
            isPrimary: img.isPrimary ?? i === 0,
          })),
        },
        variants: {
          create: item.variants.map((v, i) => ({
            name: v.name,
            colorName: v.colorName,
            colorHex: v.colorHex,
            material: v.material,
            sku: v.sku,
            priceDeltaETB: v.priceDeltaETB,
            priceDeltaUSD: v.priceDeltaUSD,
            stockQuantity: v.stockQuantity,
            imageUrl: v.imageUrl ?? null,
            isDefault: v.isDefault ?? i === 0,
          })),
        },
      },
    });
    productBySlug.set(item.slug, created.id);
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: "FURNOVA10" },
    create: {
      code: "FURNOVA10",
      description: "10% Atelier Welcome Offer on orders over ETB 60,000",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minOrderETB: 60000,
      isActive: true,
    },
    update: {},
  });

  await prisma.coupon.upsert({
    where: { code: "ADDIS5000" },
    create: {
      code: "ADDIS5000",
      description: "ETB 5,000 off Addis Ababa living room commissions",
      discountType: "FIXED_ETB",
      discountValue: 5000,
      minOrderETB: 50000,
      isActive: true,
    },
    update: {},
  });

  // 6. Promotional Banners
  const existingBanners = await prisma.promotionalBanner.count();
  if (existingBanners === 0) {
    await prisma.promotionalBanner.createMany({
      data: [
        {
          title: "Complimentary White-Glove Delivery",
          subtitle:
            "Free in-room placement in Addis Ababa on orders over ETB 75,000 · Use code FURNOVA10",
          placement: "ANNOUNCEMENT",
          isActive: true,
          sortOrder: 1,
        },
        {
          title: "Thoughtful Joinery, Built to Stay.",
          subtitle:
            "Enjoy 10% off living & dining commissions over ETB 60,000 with code FURNOVA10 — including complimentary Bole showroom consultation.",
          badgeText: "Seasonal Atelier Offer",
          ctaLabel: "Shop the Edit",
          ctaHref: "/shop",
          imageUrl: "/images/promo-atelier.jpg",
          placement: "MID_PAGE",
          isActive: true,
          sortOrder: 1,
        },
      ],
    });
  }

  // 7. Sample Verified Reviews
  const osloId = productBySlug.get("oslo-curved-boucle-sofa");
  const shebaId = productBySlug.get("sheba-solid-oak-dining-table");
  const abebaId = productBySlug.get("abeba-walnut-lounge-chair");

  const sampleReviews = [
    {
      productId: osloId,
      userId: selamUser.id,
      rating: 5,
      title: "Museum-grade upholstery & effortless Addis delivery",
      comment:
        "The curved bouclé texture looks luminous in morning daylight and the white-glove crew positioned it flawlessly in our Bole living room.",
      isVerifiedPurchase: true,
    },
    {
      productId: shebaId,
      userId: dawitUser.id,
      rating: 5,
      title: "Heirloom solid white oak finish",
      comment:
        "The chamfered tabletop edge and pillar legs feel rock solid. It comfortably seats eight without feeling heavy.",
      isVerifiedPurchase: true,
    },
    {
      productId: abebaId,
      userId: selamUser.id,
      rating: 5,
      title: "Silky walnut armrests",
      comment:
        "You notice the hand-finished joinery every time you sit down. Worth every birr.",
      isVerifiedPurchase: true,
    },
  ];

  for (const rev of sampleReviews) {
    if (!rev.productId) continue;
    await prisma.review.upsert({
      where: {
        productId_userId: {
          productId: rev.productId,
          userId: rev.userId,
        },
      },
      create: {
        productId: rev.productId,
        userId: rev.userId,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        isVerifiedPurchase: rev.isVerifiedPurchase,
        status: "PUBLISHED",
      },
      update: {},
    });

    const stats = await prisma.review.aggregate({
      where: { productId: rev.productId, status: "PUBLISHED" },
      _avg: { rating: true },
      _count: { id: true },
    });
    await prisma.product.update({
      where: { id: rev.productId },
      data: {
        ratingAverage: Number((stats._avg.rating ?? 0).toFixed(2)),
        reviewCount: stats._count.id,
      },
    });
  }

  // 8. Sample Order for Analytics & Order Tracking Verification
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && osloId && shebaId) {
    await prisma.order.create({
      data: {
        orderNumber: "FNV-2026-100101",
        trackingCode: "TRK-FNV88421",
        userId: selamUser.id,
        customerName: selamUser.name,
        customerEmail: selamUser.email,
        customerPhone: selamUser.phone || "+251911245890",
        shippingAddress: {
          country: "Ethiopia",
          region: "Addis Ababa",
          city: "Addis Ababa",
          subCity: "Bole",
          streetAddress: "Cameroon Street, Residence 14B",
        },
        deliveryOption: "ADDIS_WHITE_GLOVE",
        currency: "ETB",
        subtotal: 138000,
        discountAmount: 13800,
        deliveryFee: 0,
        taxAmount: 0,
        totalAmount: 124200,
        couponCode: "FURNOVA10",
        status: "DELIVERED",
        paymentStatus: "PAID",
        estimatedDeliveryDate: new Date(Date.now() - 2 * 86400000),
        items: {
          create: [
            {
              productId: osloId,
              productName: "Oslo Curved Bouclé Sofa",
              productSlug: "oslo-curved-boucle-sofa",
              variantName: "Warm Ivory Bouclé / Natural Oak",
              sku: "FNV-SOF-101-IVR",
              imageUrl: "/images/prod-sofa-oslo.jpg",
              unitPrice: 138000,
              quantity: 1,
              lineTotal: 138000,
            },
          ],
        },
        payments: {
          create: {
            provider: "CHAPA",
            txRef: "FNV-TX-SEED-100101",
            providerTransactionId: "CHP-VERIFIED-90812",
            amount: 124200,
            currency: "ETB",
            status: "VERIFIED",
            verifiedAt: new Date(Date.now() - 5 * 86400000),
          },
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: "FNV-2026-100102",
        trackingCode: "TRK-FNV99204",
        userId: dawitUser.id,
        customerName: dawitUser.name,
        customerEmail: dawitUser.email,
        customerPhone: dawitUser.phone || "+251922773104",
        shippingAddress: {
          country: "Ethiopia",
          region: "Addis Ababa",
          city: "Addis Ababa",
          subCity: "Kirkos",
          streetAddress: "Old Airport Villa 9",
        },
        deliveryOption: "ADDIS_WHITE_GLOVE",
        currency: "ETB",
        subtotal: 148000,
        discountAmount: 0,
        deliveryFee: 0,
        taxAmount: 0,
        totalAmount: 148000,
        status: "OUT_FOR_DELIVERY",
        paymentStatus: "PAID",
        estimatedDeliveryDate: new Date(Date.now() + 2 * 86400000),
        items: {
          create: [
            {
              productId: shebaId,
              productName: "Sheba Chamfered Solid Oak Dining Table",
              productSlug: "sheba-solid-oak-dining-table",
              variantName: "Natural Oiled Oak",
              sku: "FNV-TBL-401-OAK",
              imageUrl: "/images/prod-table-sheba.jpg",
              unitPrice: 148000,
              quantity: 1,
              lineTotal: 148000,
            },
          ],
        },
        payments: {
          create: {
            provider: "TELEBIRR",
            txRef: "FNV-TX-SEED-100102",
            providerTransactionId: "TB-8812093",
            amount: 148000,
            currency: "ETB",
            status: "VERIFIED",
            verifiedAt: new Date(Date.now() - 86400000),
          },
        },
      },
    });
  }

  console.log(
    `Seed complete! Admin login: ${adminUser.email} | Sample customer: ${selamUser.email}`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
