import { Suspense } from "react";

import Hero from "@/components/home/Hero";
import ProjectsGallerySection from "@/components/home/ProjectsGallerySection";
import DigitalCollectionsCarousel from "@/components/home/DigitalCollectionsCarousel";
import CollectionsSection from "@/components/home/CollectionsSection";
import OffersSection, { getHomeOffers } from "@/components/home/OffersSection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import LocationSection from "@/components/home/LocationSection";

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

export default function HomePage() {
  return (
    <main id="home-main">
      <Hero />

      <DigitalCollectionsCarousel />

      <ProjectsGallerySection />

      <Suspense fallback={null}>
        <HomeCommerceSections />
      </Suspense>

      <LocationSection />
    </main>
  );
}
