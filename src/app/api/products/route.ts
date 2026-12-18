import { NextRequest } from "next/server";
import { queryCatalogProducts, getCatalogFacets } from "@/lib/catalog";
import { parseCurrency } from "@/lib/currency";
import { apiOk, handleApiError } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const currency = parseCurrency(sp.get("currency"));

    const minPriceParam = sp.get("minPrice");
    const maxPriceParam = sp.get("maxPrice");
    const minRatingParam = sp.get("minRating");
    const pageParam = sp.get("page");
    const limitParam = sp.get("limit");

    const sortRaw = sp.get("sort");
    const allowedSorts = [
      "featured",
      "newest",
      "price-asc",
      "price-desc",
      "rating",
      "bestseller",
    ] as const;
    const sort = allowedSorts.includes(sortRaw as (typeof allowedSorts)[number])
      ? (sortRaw as (typeof allowedSorts)[number])
      : "featured";

    const [result, facets] = await Promise.all([
      queryCatalogProducts({
        q: sp.get("q") ?? undefined,
        category: sp.get("category") ?? undefined,
        room: sp.get("room") ?? undefined,
        collection: sp.get("collection") ?? undefined,
        color: sp.get("color") ?? undefined,
        material: sp.get("material") ?? undefined,
        minPrice: minPriceParam ? Number(minPriceParam) : undefined,
        maxPrice: maxPriceParam ? Number(maxPriceParam) : undefined,
        currency,
        inStock: sp.get("inStock") === "true",
        minRating: minRatingParam ? Number(minRatingParam) : undefined,
        sort,
        page: pageParam ? Number(pageParam) : 1,
        limit: limitParam ? Number(limitParam) : 12,
      }),
      sp.get("includeFacets") === "true" ? getCatalogFacets() : Promise.resolve(null),
    ]);

    return apiOk({
      ...result,
      ...(facets ? { facets } : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
