import PresaleArrival from "@/components/products/PresaleArrival";
import Image from "next/image";
import Link from "next/link";
import { cache } from "react";
import ProductCardActions from "@/components/products/ProductCardActions";
import { getProductBySlug, getProducts } from "@/services/products.service";

const getPresaleProducts = cache(async () => {
  const filters = { presale: true, limit: 100 };
  const first = await getProducts(filters);
  const remainingPages = Array.from(
    { length: Math.max(0, (first.pagination?.total_pages || 1) - 1) },
    (_, index) => getProducts({ ...filters, page: index + 2 })
  );
  const pages = [first, ...await Promise.all(remainingPages)];
  return pages.flatMap((page) => page.products || []);
});
const title = "Preventa de laminados HPL | Laminati Chile";
const description = "Conoce los próximos laminados HPL de Laminati Chile, sus diseños y las fechas estimadas de llegada.";
const canonical = "/preventa";

export async function generateMetadata({ searchParams }) {
  const preview = (await searchParams).vista === "previa";

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", locale: "es_CL" },
    robots: { index: !preview && (await getPresaleProducts()).length > 0, follow: true },
  };
}

function PresaleCard({ product, estimatedArrival }) {
  const cardId = `producto-${product.slug}`;
  const hasDetail = product.allow_sale !== false || product.commercial_mode === "PROJECT_ONLY";
  const ProductLabel = hasDetail ? Link : "div";
  const image = product.primary_image?.card_url || product.primary_image_url;
  const code = product.sku || product.internal_code;

  return (
    <article id={cardId} className="min-w-0 scroll-mt-24">
      <ProductLabel
        {...(hasDetail ? { href: `/productos/${encodeURIComponent(product.slug)}` } : {})}
        className="block"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-[1.5rem] bg-neutral-100 shadow-sm">
          {image && (
            <Image
              src={image}
              alt={product.primary_image?.alt_text || product.primary_image_alt || product.name}
              fill
              sizes="(max-width: 639px) 88vw, (max-width: 1023px) 45vw, 28vw"
              unoptimized={!image.startsWith("/") && !image.startsWith("https://contained-rack-ctv164ff-h.t3.storageapi.dev/products/")}
              className="object-cover"
            />
          )}
        </div>
        <h3 className="mt-3 text-sm text-neutral-950">
          {code && <strong className="mr-1.5 font-semibold">{code}</strong>}{product.name}
        </h3>
      </ProductLabel>
      <ProductCardActions
        imageId={product.primary_image?.id}
        slug={product.slug}
        name={product.name}
        sharePath={hasDetail ? undefined : `/preventa#${encodeURIComponent(cardId)}`}
      />
      <PresaleArrival estimatedArrival={estimatedArrival} />
    </article>
  );
}

export default async function PresalePage({ searchParams }) {
  const preview = (await searchParams).vista === "previa";
  const products = await getPresaleProducts();
  const showExample = preview && products.length === 0;
  const displayedProducts = showExample
    ? [(await getProductBySlug("zement-1460", { next: { revalidate: 60 } })).product].filter(Boolean)
    : products;

  return (
    <main className="site-container py-12 sm:py-16">
      <h1 className="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Preventa de laminados HPL</h1>
      <p className="mt-4 max-w-xl text-neutral-700">Conoce los próximos diseños y sus fechas estimadas de llegada.</p>

      <section className="mt-10" aria-labelledby="upcoming-products">
        <h2 id="upcoming-products" className="home-section-title">Próximos laminados</h2>
        {showExample && <p className="mt-2 text-sm text-neutral-600">Vista previa con un producto de ejemplo.</p>}
        {displayedProducts.length > 0 ? (
          <div className="mt-6 grid max-w-5xl grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-6">
            {displayedProducts.map((product) => (
              <div key={product.slug} className="w-full max-w-[300px]">
                <PresaleCard product={product} estimatedArrival={product.presale_estimated_arrival} />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-neutral-700">Aún no hay laminados anunciados para preventa.</p>
        )}
      </section>
    </main>
  );
}
