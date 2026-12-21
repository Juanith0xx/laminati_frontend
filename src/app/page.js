import { Suspense } from "react";

import Hero from "@/components/home/Hero";
import ProjectsGallerySection from "@/components/home/ProjectsGallerySection";
import DigitalCollectionsCarousel from "@/components/home/DigitalCollectionsCarousel";
import CollectionsSection from "@/components/home/CollectionsSection";
import OffersSection, { getHomeOffers } from "@/components/home/OffersSection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import LocationSection from "@/components/home/LocationSection";
import HolidayClosureModal from "@/components/public/HolidayClosureModal";

export const revalidate = 60;

/*
 * Esta sección se resuelve de forma independiente para que la consulta
 * de ofertas NO bloquee el HTML crítico del Home ni el render del Hero.
 *
 * El orden visual final se mantiene exactamente igual al anterior.
 */
async function HomeCommerceSections() {
  const offers = await getHomeOffers();
  const hasOffers = offers.length > 0;

  if (hasOffers) {
    return (
      <>
        <OffersSection offers={offers} />
        <CollectionsSection />
        <FeaturedProductsSection />
      </>
    );
  }

  return (
    <>
      <FeaturedProductsSection />
      <CollectionsSection />
    </>
  );
}

function HomeCommerceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando productos y colecciones"
      className="site-container py-14 sm:py-16 lg:py-20"
    >
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mb-3 h-3 w-24 rounded bg-neutral-200" />
        <div className="mb-4 h-9 w-3/4 max-w-96 rounded-lg bg-neutral-200 lg:h-12" />
        <div className="mb-8 h-4 w-full max-w-xl rounded bg-neutral-100 lg:mb-10" />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className={index >= 2 ? "hidden lg:block" : undefined}
            >
              <div className="aspect-[4/4.45] rounded-[1.45rem] bg-[#f3f2ee]" />
              <div className="mt-4 h-4 w-3/4 rounded bg-neutral-200" />
              <div className="mt-3 h-4 w-1/3 rounded bg-neutral-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="home-main">
      <Hero />
      <HolidayClosureModal />

      <DigitalCollectionsCarousel />

      <ProjectsGallerySection />

      <Suspense fallback={<HomeCommerceSkeleton />}>
        <HomeCommerceSections />
      </Suspense>

      <LocationSection />
    </main>
  );
}
