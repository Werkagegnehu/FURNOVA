import { z } from "zod";
import { normalizePhoneNumber } from "./ethiopia";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: z.string().trim().optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/\d/, "Password must include at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Reset token is invalid"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/\d/, "Password must include at least one number"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  preferredCurrency: z.enum(["ETB", "USD"]).optional(),
});

export const addressSchema = z
  .object({
    label: z.string().trim().min(1).max(40).default("Home"),
    fullName: z.string().trim().min(2, "Recipient name is required").max(100),
    phone: z.string().trim().min(7, "Phone number is required").max(30),
    country: z.string().trim().min(2).max(80).default("Ethiopia"),
    region: z.string().trim().min(2, "Region or state is required").max(80),
    city: z.string().trim().min(2, "City is required").max(80),
    subCity: z.string().trim().max(80).optional().or(z.literal("")),
    streetAddress: z
      .string()
      .trim()
      .min(3, "Street / house number / landmark is required")
      .max(250),
    postalCode: z.string().trim().max(24).optional().or(z.literal("")),
    deliveryNotes: z.string().trim().max(300).optional().or(z.literal("")),
    isDefault: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const check = normalizePhoneNumber(data.phone, data.country);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["phone"],
        message: check.error ?? "Invalid phone number",
      });
    }
  });

export const cartAddSchema = z.object({
  productId: z.string().cuid(),
  variantId: z.string().cuid().nullable().optional(),
  quantity: z.number().int().min(1).max(50).default(1),
});

export const cartUpdateSchema = z.object({
  itemId: z.string().cuid(),
  quantity: z.number().int().min(0).max(50),
});

export const cartCouponSchema = z.object({
  code: z.string().trim().max(40),
});

export const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(2, "Full name is required").max(100),
    customerEmail: z.string().trim().email("Valid email is required").toLowerCase(),
    customerPhone: z.string().trim().min(7, "Phone number is required").max(30),
    country: z.string().trim().min(2).max(80).default("Ethiopia"),
    region: z.string().trim().min(2, "Region is required").max(80),
    city: z.string().trim().min(2, "City is required").max(80),
    subCity: z.string().trim().max(80).optional().or(z.literal("")),
    streetAddress: z.string().trim().min(3, "Street address is required").max(250),
    postalCode: z.string().trim().max(24).optional().or(z.literal("")),
    deliveryNotes: z.string().trim().max(300).optional().or(z.literal("")),
    deliveryOption: z.enum([
      "ADDIS_WHITE_GLOVE",
      "ADDIS_STANDARD",
      "REGIONAL_FREIGHT",
      "INTERNATIONAL_AIR_SEA",
    ]),
    paymentProvider: z.enum([
      "CHAPA",
      "TELEBIRR",
      "STRIPE",
      "BANK_TRANSFER",
      "CASH_ON_DELIVERY",
    ]),
    currency: z.enum(["ETB", "USD"]).default("ETB"),
    couponCode: z.string().trim().max(40).optional().or(z.literal("")),
    saveAddress: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const check = normalizePhoneNumber(data.customerPhone, data.country);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customerPhone"],
        message: check.error ?? "Invalid phone number",
      });
    }
    if (
      data.paymentProvider === "CASH_ON_DELIVERY" &&
      data.country.toLowerCase() !== "ethiopia"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["paymentProvider"],
        message: "Cash on delivery is available only for Ethiopian addresses.",
      });
    }
  });

export const reviewSchema = z.object({
  productId: z.string().cuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Title is required").max(120),
  comment: z.string().trim().min(10, "Please share at least 10 characters").max(1500),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  name: z.string().trim().max(100).optional().or(z.literal("")),
  source: z.string().trim().max(40).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(100),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});

export const variantInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  colorName: z.string().trim().min(1).max(60),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Use hex format like #A77B52"),
  material: z.string().trim().min(2).max(120),
  sku: z.string().trim().min(2).max(64),
  priceDeltaETB: z.number().default(0),
  priceDeltaUSD: z.number().default(0),
  stockQuantity: z.number().int().min(0).default(0),
  imageUrl: z.string().trim().optional().or(z.literal("")),
  isDefault: z.boolean().default(false),
});

export const productUpsertSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  sku: z.string().trim().min(2).max(64),
  shortDescription: z.string().trim().min(10).max(320),
  description: z.string().trim().min(20).max(5000),
  categoryId: z.string().cuid(),
  room: z.enum(["LIVING_ROOM", "BEDROOM", "DINING", "OFFICE", "LIGHTING_ACCENTS"]),
  collectionTag: z.string().trim().max(80).optional().or(z.literal("")),
  priceETB: z.number().positive(),
  compareAtPriceETB: z.number().positive().nullable().optional(),
  priceUSD: z.number().positive(),
  compareAtPriceUSD: z.number().positive().nullable().optional(),
  materials: z.array(z.string().trim().min(1)).min(1),
  dimensions: z.object({
    widthCm: z.number().positive(),
    depthCm: z.number().positive(),
    heightCm: z.number().positive(),
    weightKg: z.number().positive().optional(),
    summary: z.string().trim().min(3),
  }),
  specifications: z.record(z.string(), z.string()),
  deliveryInfo: z.string().trim().min(5).max(500),
  leadTimeDays: z.number().int().min(1).max(120).default(5),
  stockQuantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  badge: z.string().trim().max(40).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isActive: z.boolean().default(true),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        cloudinaryPublicId: z.string().nullable().optional(),
        altText: z.string().trim().min(1).max(200),
        isPrimary: z.boolean().optional(),
      })
    )
    .min(1, "At least one product image is required"),
  variants: z.array(variantInputSchema).optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(32).toUpperCase(),
  description: z.string().trim().min(3).max(240),
  discountType: z.enum(["PERCENTAGE", "FIXED_ETB", "FIXED_USD"]),
  discountValue: z.number().positive(),
  minOrderETB: z.number().nonnegative().nullable().optional(),
  maxUses: z.number().int().positive().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const bannerSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().min(2).max(320),
  badgeText: z.string().trim().max(60).nullable().optional(),
  ctaLabel: z.string().trim().max(60).nullable().optional(),
  ctaHref: z.string().trim().max(240).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  placement: z.enum(["ANNOUNCEMENT", "HERO_PROMO", "MID_PAGE"]),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});
