import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, Compass, ShieldCheck, Truck } from "lucide-react";
import { getDatabaseStatus, prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/ProductCard";
import { FadeIn, RevealSection } from "@/components/ui/MotionPrimitives";
import { HomeNewsletterForm } from "@/components/home/HomeNewsletterForm";

export const dynamic = "force-dynamic";

const SEASONAL_COLLECTIONS = [
  {
    title: "Nordic Autumn",
    subtitle: "Warm European oak, oatmeal bouclé, and soft morning textures.",
    image: "/images/prod-sofa-oslo.jpg",
    href: "/shop?collection=Nordic+Autumn",
  },
  {
    title: "Addis Atelier",
    subtitle: "Architectural silhouettes tailored for Ethiopian modern residences.",
    image: "/images/prod-sofa-addis.jpg",
    href: "/shop?collection=Addis+Atelier",
  },
  {
    title: "Sculptural Stone & Oak",
    subtitle: "Honed travertine plinths paired with hand-rubbed walnut and oak.",
    image: "/images/prod-lamp-solis.jpg",
    href: "/shop?collection=Sculptural+Stone",
  },
  {
    title: "Quiet Study",
    subtitle: "Ergonomic heirloom seating and calm timber workspaces.",
    image: "/images/prod-office-chair.jpg",
    href: "/shop?room=office",
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    icon: Compass,
    title: "Architectural Proportion",
    description:
      "Every silhouette is proportioned for generous visual calm, balancing Scandinavian restraint with tactile warmth.",
  },
  {
    icon: Award,
    title: "FSC Oak, Walnut & Bouclé",
    description:
      "Kiln-dried solid European hardwoods, honed natural travertine, and high-rub Belgian textiles built for decades.",
  },
  {
    icon: Truck,
    title: "White-Glove Addis & Global Delivery",
    description:
      "In-room placement and assembly across Addis Ababa, insured regional freight in Ethiopia, and crated export worldwide.",
  },
  {
    icon: ShieldCheck,
    title: "5-Year Structural Craft Guarantee",
    description:
      "Backed by mortise-and-tenon joinery standards, dedicated concierge care, and transparent material provenance.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "The Oslo Curved Bouclé Sofa transformed our Bole residence. The white-glove team unpacked, positioned, and leveled every piece within forty minutes.",
    author: "Selamawit Tadesse",
    location: "Bole, Addis Ababa",
    piece: "Oslo Curved Bouclé Sofa",
  },
  {
    quote:
      "Solid oak craftsmanship of this caliber is rare to find locally. The Sheba dining table feels like an architectural centerpiece that will stay in our family for decades.",
    author: "Dawit Mekonnen",
    location: "Old Airport, Addis Ababa",
    piece: "Sheba Solid Oak Dining Table",
  },
  {
    quote:
      "We furnished our entire boutique studio in Hawassa through FURNOVA. Paying via Chapa was seamless and regional crated freight arrived right on schedule.",
    author: "Hannah Lindqvist & Bereket A.",
    location: "Hawassa & Stockholm",
    piece: "Zuri Credenza & Lule Dining Set",
  },
];

const INSPIRATION_GALLERY = [
  {
    title: "Sunlit Living Sanctuary",
    room: "Living Room",
    image: "/images/hero-living.jpg",
    href: "/shop?room=living-room",
  },
  {
    title: "Atelier Timber & Craft",
    room: "Dining & Storage",
    image: "/images/promo-atelier.jpg",
    href: "/shop?room=dining",
  },
  {
    title: "Restful Linen Bedroom",
    room: "Bedroom",
    image: "/images/cat-beds.jpg",
    href: "/shop?room=bedroom",
  },
  {
    title: "Gallery Credenza Wall",
    room: "Storage & Accents",
    image: "/images/cat-storage.jpg",
    href: "/shop?category=storage",
  },
];

export default async function HomePage() {
  const dbStatus = await getDatabaseStatus();

  if (!dbStatus.ready) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 sm:p-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
            PostgreSQL Setup Required
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
            Connect Your Database to Launch FURNOVA
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#77736E]">
            {dbStatus.reason === "missing_env"
              ? "No .env file with DATABASE_URL was found yet. Create .env from .env.example and restart the server."
              : "DATABASE_URL is set, but the PostgreSQL database is unreachable or migrations have not been applied yet."}
          </p>
          <pre className="mt-5 overflow-x-auto border border-[#E3DCD0] bg-[#F8F6F1] p-4 text-xs text-[#242424]">
{`Copy-Item .env.example .env
# Edit .env and set DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/furnova?schema=public"
& "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe" -h 127.0.0.1 -U postgres -c "CREATE DATABASE furnova;"
npx.cmd prisma migrate deploy
npm.cmd run db:seed`}
          </pre>
        </div>
      </div>
    );
  }

  const [
    categories,
    featuredRaw,
    newArrivalsRaw,
    bestSellersRaw,
    promoBanner,
  ] = await Promise.all([
    prisma.category.findMany({
      where: { isFeatured: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
    }),
    prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: PRODUCT_CARD_INCLUDE,
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.product.findMany({
      where: { isActive: true, isNewArrival: true },
      include: PRODUCT_CARD_INCLUDE,
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.product.findMany({
      where: { isActive: true, isBestSeller: true },
      include: PRODUCT_CARD_INCLUDE,
      orderBy: { ratingAverage: "desc" },
      take: 4,
    }),
    prisma.promotionalBanner.findFirst({
      where: { placement: "MID_PAGE", isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const featuredProducts = featuredRaw.map(serializeProduct);
  const newArrivals = newArrivalsRaw.map(serializeProduct);
  const bestSellers = bestSellersRaw.map(serializeProduct);

  return (
    <div>
      {/* C. Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E3DCD0] bg-[#EFE9DE]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center lg:grid-cols-12">
          <div className="px-4 py-14 sm:px-6 lg:col-span-5 lg:px-8 lg:py-24">
            <FadeIn>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#A77B52]">
                FURNOVA Atelier · Addis Ababa &amp; Worldwide
              </p>
              <h1 className="mt-4 font-editorial text-4xl font-medium leading-[1.08] tracking-tight text-[#242424] sm:text-5xl lg:text-6xl">
                Create a Home That Feels Like You.
              </h1>
              <p className="mt-6 max-w-md text-base leading-relaxed text-[#77736E]">
                Sculptural solid oak, honed travertine, and tactile bouclé furniture
                designed with quiet Scandinavian restraint and warm architectural
                soul.
              </p>

              <div className="mt-9 flex flex-wrap gap-3.5">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2.5 bg-[#242424] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF] transition-colors hover:bg-[#A77B52]"
                >
                  Shop Collection
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/collections"
                  className="inline-flex items-center gap-2 border border-[#242424] bg-transparent px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#242424] transition-colors hover:bg-[#242424] hover:text-white"
                >
                  Explore Designs
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#242424]/15 pt-6 text-xs">
                <div>
                  <p className="font-semibold text-[#242424]">Solid Oak</p>
                  <p className="mt-0.5 text-[#77736E]">FSC Timber Craft</p>
                </div>
                <div>
                  <p className="font-semibold text-[#242424]">Addis Delivery</p>
                  <p className="mt-0.5 text-[#77736E]">White-Glove Setup</p>
                </div>
                <div>
                  <p className="font-semibold text-[#242424]">ETB &amp; USD</p>
                  <p className="mt-0.5 text-[#77736E]">Chapa · Telebirr</p>
                </div>
              </div>
            </FadeIn>
          </div>

          <div className="relative aspect-[16/11] w-full overflow-hidden lg:col-span-7 lg:aspect-auto lg:h-[640px]">
            <Image
              src="/images/hero-living.jpg"
              alt="FURNOVA sunlit luxury living room featuring curved warm ivory bouclé sofa and solid oak coffee table"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* D. Featured Categories (All 8) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <RevealSection>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                Curated Silhouettes
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                Explore by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              Browse Full Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="group relative overflow-hidden border border-[#E3DCD0] bg-[#FFFFFF]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFE9DE]">
                  <Image
                    src={category.imageUrl}
                    alt={category.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3.5">
                  <span className="font-editorial text-xl font-medium text-[#242424] transition-colors group-hover:text-[#A77B52]">
                    {category.name}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#77736E] transition-transform group-hover:translate-x-1 group-hover:text-[#A77B52]" />
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* E. Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="border-y border-[#E3DCD0] bg-[#FFFFFF]/55 py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealSection>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                    Signature Edit
                  </p>
                  <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                    Featured Pieces
                  </h2>
                </div>
                <Link
                  href="/shop?sort=featured"
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] hover:text-[#A77B52]"
                >
                  View All Featured
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </RevealSection>
          </div>
        </section>
      )}

      {/* I. Mid-Page Promotional Banner */}
      <section className="relative overflow-hidden bg-[#242424] text-[#F8F6F1]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12">
          <div className="relative aspect-[16/10] w-full lg:col-span-7 lg:aspect-auto lg:min-h-[460px]">
            <Image
              src={promoBanner?.imageUrl || "/images/promo-atelier.jpg"}
              alt={promoBanner?.title || "FURNOVA Craft Atelier"}
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center px-6 py-14 sm:px-10 lg:col-span-5 lg:px-14">
            <RevealSection>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                {promoBanner?.badgeText || "Bespoke Atelier Offer"}
              </p>
              <h2 className="mt-3 font-editorial text-3xl font-medium leading-tight text-[#FFFFFF] sm:text-4xl">
                {promoBanner?.title || "Thoughtful Joinery, Built to Stay."}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#EFE9DE]/80">
                {promoBanner?.subtitle ||
                  "Use code FURNOVA10 for 10% off living & dining commissions over ETB 60,000, including complimentary Addis Ababa white-glove assembly."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href={promoBanner?.ctaHref || "/shop"}
                  className="inline-flex items-center gap-2 bg-[#A77B52] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#8A623D]"
                >
                  {promoBanner?.ctaLabel || "Shop Atelier Edit"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* F. New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <RevealSection>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                  Just Arrived
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                  New Arrivals
                </h2>
              </div>
              <Link
                href="/shop?sort=newest"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] hover:text-[#A77B52]"
              >
                Explore Latest Releases
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </RevealSection>
        </section>
      )}

      {/* H. Seasonal Collections */}
      <section className="border-y border-[#E3DCD0] bg-[#EFE9DE]/70 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection>
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                Seasonal Capsules
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                Curated Material Collections
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {SEASONAL_COLLECTIONS.map((col) => (
                <Link
                  key={col.title}
                  href={col.href}
                  className="group flex flex-col overflow-hidden border border-[#E3DCD0] bg-[#FFFFFF]"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE9DE]">
                    <Image
                      src={col.image}
                      alt={col.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="font-editorial text-2xl font-medium text-[#242424] group-hover:text-[#A77B52]">
                        {col.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#77736E]">
                        {col.subtitle}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#242424]">
                      Explore Capsule <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* G. Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <RevealSection>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                  Collector Favorites
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                  Best Sellers
                </h2>
              </div>
              <Link
                href="/shop?sort=bestseller"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] hover:text-[#A77B52]"
              >
                Shop Most Loved
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </RevealSection>
        </section>
      )}

      {/* J. Why Choose FURNOVA */}
      <section className="border-y border-[#E3DCD0] bg-[#FFFFFF] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                The FURNOVA Standard
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                Why Choose FURNOVA
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_CHOOSE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="border border-[#E3DCD0] bg-[#F8F6F1] p-6"
                  >
                    <div className="flex h-11 w-11 items-center justify-center border border-[#E3DCD0] bg-[#FFFFFF] text-[#A77B52]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 font-editorial text-2xl font-medium text-[#242424]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#77736E]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* L. Interior Inspiration Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <RevealSection>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                Architectural Lookbook
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                Interior Inspiration Gallery
              </h2>
            </div>
            <Link
              href="/collections"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] hover:text-[#A77B52]"
            >
              View Lookbook
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INSPIRATION_GALLERY.map((scene) => (
              <Link
                key={scene.title}
                href={scene.href}
                className="group relative aspect-[4/5] overflow-hidden border border-[#E3DCD0] bg-[#EFE9DE]"
              >
                <Image
                  src={scene.image}
                  alt={scene.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#242424]/75 via-[#242424]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-[#FFFFFF]">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#EFE9DE]/85">
                    {scene.room}
                  </p>
                  <p className="mt-1 font-editorial text-2xl font-medium">
                    {scene.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* K. Customer Testimonials */}
      <section className="border-y border-[#E3DCD0] bg-[#EFE9DE]/60 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
                In Client Residences
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                Words From Our Collectors
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <blockquote
                  key={item.author}
                  className="flex flex-col justify-between border border-[#E3DCD0] bg-[#FFFFFF] p-7"
                >
                  <p className="font-editorial text-xl italic leading-relaxed text-[#242424]">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <footer className="mt-6 border-t border-[#E3DCD0] pt-4 text-xs">
                    <p className="font-semibold text-[#242424]">{item.author}</p>
                    <p className="mt-0.5 text-[#77736E]">
                      {item.location} · {item.piece}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* M. Newsletter Subscription */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <RevealSection>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
            Private Invitations
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
            Receive the FURNOVA Atelier Journal
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#77736E]">
            First access to limited timber editions, architectural home tours in
            Addis Ababa, and private seasonal showroom previews.
          </p>
          <HomeNewsletterForm />
        </RevealSection>
      </section>
    </div>
  );
}
