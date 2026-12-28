import { Poppins } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import DeferredGlobalExtras from "@/components/performance/DeferredGlobalExtras";
import "./globals.css";
import "./theme.css";

const SITE_URL = "https://laminati.cl";
const PRODUCT_STORAGE_ORIGIN =
  "https://contained-rack-ctv164ff-h.t3.storageapi.dev";

const API_ORIGIN = (() => {
  try {
    return process.env.NEXT_PUBLIC_API_URL
      ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
      : null;
  } catch {
    return null;
  }
})();

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const ORGANIZATION_LOGO =
  `${SITE_URL}/images/logo-laminati-world.png`;

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "Laminati Chile",
  legalName: "Laminati Chile Spa",
  url: SITE_URL,
  logo: ORGANIZATION_LOGO,
  description:
    "Distribuidor oficial de Abet Laminati en Chile. Laminados HPL, MEG, superficies y adhesivos para arquitectura, mobiliario y diseño.",
  email: "contacto@laminati.cl",
  telephone: "+56442890784",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Av. Santa Rosa 5415",
    addressLocality: "San Miguel",
    addressRegion: "Región Metropolitana",
    addressCountry: "CL",
  },
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+56442890784",
    email: "contacto@laminati.cl",
    contactType: "customer service",
    areaServed: "CL",
    availableLanguage: ["es"],
  },
};

const serializedOrganizationJsonLd =
  JSON.stringify(organizationJsonLd).replace(
    /</g,
    "\\u003c"
  );

const DEFAULT_TITLE =
  "Laminati Chile | Laminados HPL Abet Laminati y superficies";

const DEFAULT_DESCRIPTION =
  "Laminati Chile, distribuidor oficial de Abet Laminati en Chile. Laminados HPL, MEG, superficies y adhesivos para arquitectura, mobiliario y diseño.";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-site",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Laminati Chile",
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  creator: "Laminati Chile",
  publisher: "Laminati Chile",

  manifest: "/manifest.webmanifest",

  icons: {
    icon: [
      {
        url: "/icons/icon-192.png?v=2",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/icon-512.png?v=2",
        sizes: "512x512",
        type: "image/png",
      },
      {
        url: "/icons/icon-1024.png?v=2",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png?v=2",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },

  appleWebApp: {
    capable: true,
    title: "Laminati Chile",
    statusBarStyle: "default",
  },

  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    siteName: "Laminati Chile",
    locale: "es_CL",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

export const viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning className={poppins.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            if (localStorage.getItem("laminati-theme") === "dark") {
              document.documentElement.dataset.theme = "dark";
            }
          } catch {}
        ` }} />
        {/* iOS / iPadOS: icono explícito para "Agregar a inicio".
            El query ?v=2 fuerza a Safari a solicitar una versión nueva. */}
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png?v=2"
        />
        <meta
          name="apple-mobile-web-app-capable"
          content="yes"
        />
        <meta
          name="apple-mobile-web-app-title"
          content="Laminati Chile"
        />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="default"
        />
        <meta
          name="mobile-web-app-capable"
          content="yes"
        />

        <link
          rel="preconnect"
          href={PRODUCT_STORAGE_ORIGIN}
          crossOrigin="anonymous"
        />
        <link
          rel="dns-prefetch"
          href={PRODUCT_STORAGE_ORIGIN}
        />

        {API_ORIGIN ? (
          <>
            <link
              rel="preconnect"
              href={API_ORIGIN}
              crossOrigin="anonymous"
            />
            <link
              rel="dns-prefetch"
              href={API_ORIGIN}
            />
          </>
        ) : null}
      </head>

      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializedOrganizationJsonLd,
          }}
        />

        <a
          href="#site-content"
          className="sr-only fixed left-3 top-3 z-[100] rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white focus:not-sr-only"
        >
          Saltar al contenido
        </a>

        <Navbar />

        <div id="site-content">
          {children}
        </div>

        <Footer />

        {/*
          Componentes globales no críticos:
          - Analytics se carga después del primer render.
          - WhatsApp y Feedback esperan a que el navegador quede libre.
          Esto evita competir con el LCP del Home.
        */}
        <DeferredGlobalExtras />

        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? (
          <GoogleAnalytics
            gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
          />
        ) : null}
      </body>
    </html>
  );
}
