import HolidayClosureModal from "@/components/public/HolidayClosureModal";
import Hero from "@/components/home/Hero";
import ProjectsGallerySection from "@/components/home/ProjectsGallerySection";
import DigitalCollectionsCarousel from "@/components/home/DigitalCollectionsCarousel";
import CollectionsSection from "@/components/home/CollectionsSection";
import OffersSection from "@/components/home/OffersSection";
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection";
import LocationSection from "@/components/home/LocationSection";

export const revalidate = 60;


export default function HomePage() {
  return (
    <main id="home-main">
      <HolidayClosureModal />

      <Hero />

      <DigitalCollectionsCarousel />

      <ProjectsGallerySection />

      <OffersSection />

      <FeaturedProductsSection />

      <CollectionsSection />

      <LocationSection />
    </main>
  );
}
