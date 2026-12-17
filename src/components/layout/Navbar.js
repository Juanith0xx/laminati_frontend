"use client";
import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCartStore } from "@/store/cartStore";
import { AUTH_CHANGED_EVENT, getStoredUser, } from "@/services/auth.service";
import { apiRequest, } from "@/services/api";
import { trackEvent } from "@/services/analytics.service";
import { connectRealtimeSocket, disconnectRealtimeSocket, } from "@/services/realtimeSocket.service";
const ProductSearch = dynamic(() => import("./ProductSearch"), {
    ssr: false,
    loading: () => null,
});
const AdminNotificationCenter = dynamic(() => import("@/components/admin/AdminNotificationCenter"), {
    ssr: false,
    loading: () => null,
});
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api").replace(/\/$/, "");
const WHATSAPP_NUMBER = String(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ""
).replace(/\D/g, "");

const getWhatsAppContextMessage = (pathname) => {
    if (pathname === "/") {
        return "Hola Laminati, quisiera hacer una consulta desde su sitio web.";
    }

    if (pathname.startsWith("/productos")) {
        return "Hola Laminati, estoy revisando sus productos y quisiera recibir más información.";
    }

    if (pathname.startsWith("/colecciones")) {
        return "Hola Laminati, estoy revisando sus colecciones y quisiera recibir asesoría.";
    }

    if (pathname.startsWith("/carrito")) {
        return "Hola Laminati, necesito ayuda con mi compra.";
    }

    if (pathname.startsWith("/proyectos")) {
        return "Hola Laminati, quisiera conversar sobre un proyecto.";
    }

    return "Hola Laminati, quisiera hacer una consulta desde su sitio web.";
};

const navItems = [
    {
        label: "Inicio",
        href: "/",
    },
    {
        label: "Productos",
        href: "/productos",
    },
    {
        label: "Proyectos",
        href: "/proyectos",
    },
    {
        label: "Contacto",
        href: "/contacto",
    },
    {
        label: "Nosotros",
        href: "/nosotros",
    },
];
const getUserDisplayName = (user) => {
    if (!user) {
        return "";
    }
    const firstName = String(user.first_name ||
        user.firstName ||
        "").trim();
    const lastName = String(user.last_name ||
        user.lastName ||
        "").trim();
    const fullName = [
        firstName,
        lastName,
    ]
        .filter(Boolean)
        .join(" ")
        .trim();
    if (fullName) {
        return fullName;
    }
    return String(user.name ||
        user.full_name ||
        user.fullName ||
        user.email ||
        "").trim();
};
const getUserInitials = (user) => {
    if (!user) {
        return "AD";
    }
    const firstName = String(user.first_name ||
        user.firstName ||
        "").trim();
    const lastName = String(user.last_name ||
        user.lastName ||
        "").trim();
    if (firstName || lastName) {
        return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    const fullName = String(user.name ||
        user.full_name ||
        user.fullName ||
        "").trim();
    if (fullName) {
        const parts = fullName
            .split(/\s+/)
            .filter(Boolean);
        if (parts.length === 1) {
            return parts[0].charAt(0).toUpperCase();
        }
        return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    const email = String(user.email ||
        "").trim();
    if (email) {
        return email.charAt(0).toUpperCase();
    }
    return "AD";
};
export default function Navbar() {
    const pathname = usePathname();
    const isAdminArea = pathname?.startsWith("/admin");
    const [menuOpen, setMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    /* =========================================
       MENÚ DE ACCESO / REGISTRO
       Mantiene el aspecto actual del Navbar
       mientras está cerrado.
    ========================================= */
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const accountMenuRef = useRef(null);
    /* =========================================
       SESIÓN DE USUARIO
    ========================================= */
    const [sessionUser, setSessionUser,] = useState(null);
    const userInitials = getUserInitials(sessionUser);
    const userDisplayName = getUserDisplayName(sessionUser);
    const userAvatarUrl = String(sessionUser?.avatar_url ||
        "").trim();
    const sessionRole = String(sessionUser?.role || "")
        .trim()
        .toUpperCase();

    const isStaffSession = [
        "ADMIN",
        "VENDEDOR",
    ].includes(sessionRole);
    const accountHref = sessionRole ===
        "GERENCIA_ITALIA"
        ? "/gerencia/perfil"
        : ["ADMIN", "VENDEDOR"].includes(sessionRole)
            ? "/admin/perfil"
            : "/mi-cuenta";
    const accountAriaLabel = sessionRole ===
        "GERENCIA_ITALIA"
        ? "Ir a mi perfil de Gerencia"
        : ["ADMIN", "VENDEDOR"].includes(sessionRole)
            ? "Ir a mi perfil del backoffice"
            : sessionRole ===
                "USUARIO_EMPRESA"
                ? "Ir a mi empresa"
                : "Ir a mi cuenta";
    /* =========================================
       MENÚ DE PRODUCTOS
    ========================================= */
    const [productsOpen, setProductsOpen,] = useState(false);
    const [mobileProductsOpen, setMobileProductsOpen,] = useState(false);
    const [mobileProductGroup, setMobileProductGroup,] = useState("laminados");
    const [activeProductGroup, setActiveProductGroup,] = useState("laminados");
    const [activeHplBrand, setActiveHplBrand,] = useState("abet");
    const [catalogBrands, setCatalogBrands,] = useState([]);
    const [activeLaminateBrandId, setActiveLaminateBrandId,] = useState(null);
    const [catalogLoading, setCatalogLoading,] = useState(false);
    const [catalogError, setCatalogError,] = useState("");
    const items = useCartStore((state) => state.items);
    /**
  
  *   * Cantidad de PRODUCTOS DISTINTOS en el carrito.*
  
  *   **
  
  *   * Ejemplos:*
  
  *   * - 10 unidades de Apple Tree 668 = 1*
  
  *   * - 3 unidades de Samoa 1860 = 1*
  
  *   * - Apple Tree + Samoa = 2*
  
  *   **
  
  *   * No suma item.quantity.*
  
  *   */
    const totalProducts = new Set(items.map((item, index) => item.product_id ||
        item.id ||
        item.slug ||
        `cart-item-${index}`)).size;
    const cartAriaLabel = totalProducts === 1
        ? "Carrito con 1 producto"
        : `Carrito con ${totalProducts} productos`;
    const isActive = (href) => {
        if (href === "/") {
            return pathname === "/";
        }
        return pathname.startsWith(href);
    };
    const normalizeCatalogName = (value) => String(value || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    const laminateBrands = catalogBrands.filter((brand) => {
        const name = normalizeCatalogName(brand?.name);
        return (name.includes("abet") ||
            name.includes("karikal"));
    });
    const activeLaminateBrand = laminateBrands.find((brand) => brand.id ===
        activeLaminateBrandId) ||
        laminateBrands[0] ||
        null;
    /* =========================================
       CARGAR MARCAS + COLECCIONES
       BAJO DEMANDA: evita competir con LCP.
    ========================================= */
    useEffect(() => {
        const shouldLoadCatalog = productsOpen ||
            mobileProductsOpen;
        if (!shouldLoadCatalog ||
            catalogBrands.length > 0) {
            return undefined;
        }
        const controller = new AbortController();
        const loadCatalogNavigation = async () => {
            try {
                setCatalogLoading(true);
                setCatalogError("");
                const response = await fetch(`${API_BASE_URL}/catalog/navigation`, {
                    method: "GET",
                    signal: controller.signal,
                    cache: "no-store",
                });
                const data = await response.json();
                if (!response.ok ||
                    !data?.success) {
                    throw new Error(data?.message ||
                        "No fue posible cargar el catálogo.");
                }
                const brands = Array.isArray(data.brands)
                    ? data.brands
                    : [];
                setCatalogBrands(brands);
                const laminates = brands.filter((brand) => {
                    const name = String(brand?.name ||
                        "")
                        .trim()
                        .toLowerCase()
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "");
                    return (name.includes("abet") ||
                        name.includes("karikal"));
                });
                setActiveLaminateBrandId((current) => current &&
                    laminates.some((brand) => brand.id ===
                        current)
                    ? current
                    : laminates[0]
                        ?.id ||
                        null);
            }
            catch (error) {
                if (error?.name ===
                    "AbortError") {
                    return;
                }
                console.error("Error cargando navegación del catálogo:", error);
                setCatalogBrands([]);
                setActiveLaminateBrandId(null);
                setCatalogError("No fue posible cargar las colecciones.");
            }
            finally {
                if (!controller.signal.aborted) {
                    setCatalogLoading(false);
                }
            }
        };
        loadCatalogNavigation();
        return () => {
            controller.abort();
        };
    }, [
        productsOpen,
        mobileProductsOpen,
        catalogBrands.length,
    ]);
    /* =========================================*
  
  *     CERRAR MENÚS AL CAMBIAR RUTA*
  
  *  ========================================= */
    useEffect(() => {
        setMenuOpen(false);
        setSearchOpen(false);
        setProductsOpen(false);
        setAccountMenuOpen(false);
        setMobileProductsOpen(false);
        setMobileProductGroup("laminados");
        setActiveProductGroup("laminados");
    }, [pathname]);
    /* =========================================
       SINCRONIZAR SESIÓN
       La autenticación real se valida en backend
       mediante cookie HttpOnly.
    ========================================= */
    useEffect(() => {
        let active = true;
        const isSupportedRole = (role) => [
            "ADMIN",
            "VENDEDOR",
            "GERENCIA_ITALIA",
            "CLIENTE",
            "USUARIO_EMPRESA",
        ].includes(String(role || "")
            .trim()
            .toUpperCase());
        const syncSession = async () => {
            const cachedUser = getStoredUser();
            if (active &&
                cachedUser &&
                isSupportedRole(cachedUser.role)) {
                setSessionUser(cachedUser);
            }
            try {
                const response = await apiRequest("/auth/viewer");
                if (!active) {
                    return;
                }
                const currentUser = response?.user ||
                    null;
                if (currentUser &&
                    isSupportedRole(currentUser.role)) {
                    setSessionUser(currentUser);
                    return;
                }
                setSessionUser(null);
            }
            catch (error) {
                if (!active) {
                    return;
                }
                if (error?.status === 401 ||
                    error?.status === 403) {
                    setSessionUser(null);
                    if (typeof window !==
                        "undefined") {
                        window.localStorage.removeItem("user");
                    }
                    return;
                }
                if (!cachedUser) {
                    setSessionUser(null);
                }
            }
        };
        syncSession();
        const handleSessionChange = () => {
            syncSession();
        };
        window.addEventListener("storage", handleSessionChange);
        window.addEventListener(AUTH_CHANGED_EVENT, handleSessionChange);
        return () => {
            active = false;
            window.removeEventListener("storage", handleSessionChange);
            window.removeEventListener(AUTH_CHANGED_EVENT, handleSessionChange);
        };
    }, []);
    /* =========================================
       PRESENCIA REALTIME GLOBAL
       Una sola conexión compartida para cualquier
       usuario autenticado. Las salas privadas se
       siguen resolviendo en backend por rol.
    ========================================= */
    useEffect(() => {
        if (!sessionUser?.id) {
            /*
             * Sólo cerramos realtime cuando ya no existe
             * una sesión autenticada. No lo cerramos en el
             * cleanup porque el socket es compartido por
             * Navbar, notificaciones y presencia.
             */
            disconnectRealtimeSocket();
            return;
        }
        connectRealtimeSocket();
    }, [sessionUser?.id]);
    /* =========================================
       CERRAR MENÚ DE CUENTA AL HACER CLICK
       FUERA DEL POPOVER
    ========================================= */
    useEffect(() => {
        const handlePointerDown = (event) => {
            if (accountMenuRef.current &&
                !accountMenuRef.current.contains(event.target)) {
                setAccountMenuOpen(false);
            }
        };
        document.addEventListener("pointerdown", handlePointerDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
        };
    }, []);
    /* =========================================*
  
  *     ESCAPE*
  
  *  ========================================= */
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setSearchOpen(false);
                setMenuOpen(false);
                setProductsOpen(false);
                setMobileProductsOpen(false);
                setAccountMenuOpen(false);
            }
        };
        window.addEventListener("keydown", handleEscape);
        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, []);
    useEffect(() => {
        if (typeof window === "undefined") {
            return undefined;
        }

        const isResponsive = window.matchMedia("(max-width: 1023px)").matches;

        if (!isResponsive || (!menuOpen && !searchOpen)) {
            return undefined;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [menuOpen, searchOpen]);
    const toggleSearch = () => {
        setSearchOpen((current) => !current);
        setMenuOpen(false);
        setProductsOpen(false);
        setAccountMenuOpen(false);
    };
    const toggleMenu = () => {
        setMenuOpen((current) => !current);
        setSearchOpen(false);
        setProductsOpen(false);
        setAccountMenuOpen(false);
    };
    /*
     * Los filtros del catálogo cambian solamente el query string
     * (/productos?collection=...), por lo que `pathname` sigue
     * siendo /productos y el efecto que escucha pathname no se
     * vuelve a ejecutar. Cerramos el menú explícitamente al
     * seleccionar cualquier enlace del catálogo móvil.
     */
    const closeMobileNavigation = () => {
        setMenuOpen(false);
        setMobileProductsOpen(false);
        setMobileProductGroup("laminados");
        setSearchOpen(false);
        setProductsOpen(false);
        setAccountMenuOpen(false);
    };
    const handleMobileWhatsAppClick = (event) => {
        event.preventDefault();

        if (!WHATSAPP_NUMBER) {
            return;
        }

        setMenuOpen(false);
        setSearchOpen(false);

        void trackEvent(
            "WHATSAPP_CLICK",
            {
                metadata: {
                    source: "mobile_tabbar",
                },
            }
        );

        const baseMessage =
            getWhatsAppContextMessage(pathname);

        const currentUrl =
            typeof window !== "undefined"
                ? window.location.href
                : "";

        const message =
            currentUrl
                ? `${baseMessage}\n\nPágina: ${currentUrl}`
                : baseMessage;

        const url =
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                message
            )}`;

        window.open(
            url,
            "_blank",
            "noopener,noreferrer"
        );
    };
    const openDesktopProducts = () => {
        setProductsOpen(true);
        setSearchOpen(false);
        setAccountMenuOpen(false);
    };
    const toggleDesktopProducts = () => {
        setProductsOpen((current) => !current);
        setSearchOpen(false);
        setAccountMenuOpen(false);
    };
    const toggleMobileProducts = () => {
        setMobileProductsOpen((current) => !current);
    };
    const toggleMobileProductGroup = (group) => {
        setMobileProductGroup((current) => current === group
            ? null
            : group);
    };
    return (<>

      <header className="sticky top-0 z-50 hidden border-b border-black/5 bg-white/95 backdrop-blur-xl lg:block" onMouseLeave={() => {
            setProductsOpen(false);
            setAccountMenuOpen(false);
        }}>

        {/* NAV PRINCIPAL */}

        <div className="site-container flex h-[72px] items-center justify-between">

          {/* LOGO */}

          <Link href="/" aria-label="Ir al inicio" onMouseEnter={() => setProductsOpen(false)} className="flex shrink-0 items-center">
            <Image src="/images/logo-laminati-world.png" alt="Laminati World" width={600} height={180} sizes="(max-width: 639px) 125px, (max-width: 767px) 140px, (max-width: 1023px) 155px, (max-width: 1279px) 175px, 190px" loading="eager" className="h-auto w-[125px] object-contain sm:w-[140px] md:w-[155px] lg:w-[175px] xl:w-[190px]"/>
          </Link>

          {/* =====================================
            NAVEGACIÓN DESKTOP
        ===================================== */}

          <nav className="hidden items-center gap-7 lg:flex xl:gap-9">

            {navItems.map((item) => {
            const active = isActive(item.href);
            if (item.label ===
                "Productos") {
                return (<div key={item.href} className="relative" onMouseEnter={openDesktopProducts}>
                      <button type="button" onClick={toggleDesktopProducts} aria-expanded={productsOpen} aria-controls="desktop-products-menu" className={`relative flex items-center gap-1.5 py-2 text-sm font-medium transition-colors ${active ||
                        productsOpen
                        ? "text-black"
                        : "text-neutral-600 hover:text-black"}`}>
                        <span>
                          Productos
                        </span>

                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`transition-transform duration-200 ${productsOpen
                        ? "rotate-180"
                        : ""}`}>
                          <path d="m7 9 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>

                        {active && (<span className="absolute inset-x-0 -bottom-1 h-px bg-black"/>)}
                      </button>
                    </div>);
            }
            return (<Link key={item.href} href={item.href} onMouseEnter={() => setProductsOpen(false)} className={`relative py-2 text-sm font-medium transition-colors ${active
                    ? "text-black"
                    : "text-neutral-600 hover:text-black"}`}>
                    {item.label}

                    {active && (<span className="absolute inset-x-0 -bottom-1 h-px bg-black"/>)}
                  </Link>);
        })}

          </nav>

          {/* ACCIONES */}

          <div className="flex items-center gap-2" onMouseEnter={() => setProductsOpen(false)}>

            {/* BUSCAR */}

            <button type="button" onClick={toggleSearch} aria-label={searchOpen
            ? "Cerrar buscador"
            : "Buscar productos"} aria-expanded={searchOpen} className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${searchOpen
            ? "border-black bg-black text-white"
            : "border-black/10 text-black hover:bg-neutral-100"}`}>

              {searchOpen ? (<span className="text-xl leading-none">

                  ×

                </span>) : (<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">

                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7"/>

                  <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>

                </svg>)}

            </button>

            {/* CENTRO DE NOTIFICACIONES BACKOFFICE */}

            {[
            "ADMIN",
            "VENDEDOR",
        ].includes(sessionRole) && (<AdminNotificationCenter />)}

            {/* SESIÓN / LOGIN DESKTOP */}

            {sessionUser ? (sessionRole === "VENDEDOR" ? (<Link href={accountHref} aria-label={accountAriaLabel} className="hidden max-w-[190px] items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-black lg:flex">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black text-[9px] font-semibold uppercase tracking-[0.06em] text-white">
                    {userAvatarUrl ? (<img src={userAvatarUrl} alt={userDisplayName || "Foto de perfil"} className="h-full w-full object-cover"/>) : (userInitials)}
                  </span>

                  <span className="truncate">
                    {userDisplayName || "Vendedor"}
                  </span>
                </Link>) : (<Link href={accountHref} aria-label={accountAriaLabel} className="hidden h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-black/10 bg-white transition hover:bg-neutral-100 lg:flex">
                  {userAvatarUrl ? (<img src={userAvatarUrl} alt={userDisplayName || "Foto de perfil"} className="h-full w-full object-cover"/>) : (<span className="text-xs font-semibold uppercase leading-none tracking-[0.06em]" style={{ color: "#171717" }}>
                      {userInitials}
                    </span>)}
                </Link>)) : (<div ref={accountMenuRef} className="relative hidden lg:block">
                <button type="button" onClick={() => {
                setAccountMenuOpen((current) => !current);
                setSearchOpen(false);
                setProductsOpen(false);
            }} aria-expanded={accountMenuOpen} aria-haspopup="menu" className="rounded-full px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-black">
                  Ingresar
                </button>

                <>
                  {accountMenuOpen && (<div role="menu" className="absolute right-0 top-[calc(100%+10px)] z-[80] w-[290px] overflow-hidden rounded-2xl border border-black/[0.08] bg-white p-2 shadow-[0_24px_70px_rgba(0,0,0,0.14)]">
                      <div className="px-3 pb-2 pt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                          Tu cuenta
                        </p>
                      </div>

                      <Link href="/login" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="group flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition hover:bg-neutral-50">
                        <span>
                          <span className="block text-sm font-semibold text-neutral-950">
                            Iniciar sesión
                          </span>

                          <span className="mt-0.5 block text-[11px] leading-4 text-neutral-600">
                            Accede a tu cuenta Laminati.
                          </span>
                        </span>

                        <span className="text-sm text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-black">
                          →
                        </span>
                      </Link>

                      <div className="my-1 h-px bg-black/[0.06]"/>

                      <Link href="/registro" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="group flex items-center justify-between gap-4 rounded-xl bg-[#f6f1eb] px-3 py-3 transition hover:bg-[#efe7de]">
                        <span>
                          <span className="block text-sm font-semibold text-neutral-950">
                            Crear cuenta
                          </span>

                          <span className="mt-0.5 block text-[11px] leading-4 text-neutral-600">
                            Regístrate para comprar y cotizar.
                          </span>
                        </span>

                        <span className="text-sm text-[#8b6d52] transition-transform group-hover:translate-x-0.5">
                          →
                        </span>
                      </Link>
                    </div>)}
                </>
              </div>)}

            {/* =====================================*

*                CARRITO*

*                Icono en todas las resoluciones.*

*                Badge = productos distintos.*

*            ===================================== */}

            <Link href="/carrito" aria-label={cartAriaLabel} title="Carrito" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-black/10 text-black transition hover:bg-neutral-100">

              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">

                <path d="M4 6H6L8 16H18L20 9H7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>

                <circle cx="9" cy="20" r="1" fill="currentColor"/>

                <circle cx="17" cy="20" r="1" fill="currentColor"/>

              </svg>

              {totalProducts >
            0 && (<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white">

                  {totalProducts}

                </span>)}

            </Link>

            {/* HAMBURGUESA */}

            <button type="button" onClick={toggleMenu} aria-label={menuOpen
            ? "Cerrar menú"
            : "Abrir menú"} aria-expanded={menuOpen} className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 transition hover:bg-neutral-100 lg:hidden">

              <span className="relative h-4 w-5">

                <span className={`absolute left-0 top-0.5 h-px w-5 bg-black transition-all duration-300 ${menuOpen
            ? "translate-y-[6px] rotate-45"
            : ""}`}/>

                <span className={`absolute left-0 top-[7px] h-px w-5 bg-black transition-all duration-300 ${menuOpen
            ? "opacity-0"
            : "opacity-100"}`}/>

                <span className={`absolute bottom-0.5 left-0 h-px w-5 bg-black transition-all duration-300 ${menuOpen
            ? "-translate-y-[6px] -rotate-45"
            : ""}`}/>

              </span>

            </button>

          </div>

        </div>

        {/* =====================================
            MENÚ PRODUCTOS DESKTOP
            Mantiene el efecto visual del
            mega menú anterior.
        ===================================== */}

        <>

          {productsOpen &&
            !searchOpen && (<div id="desktop-products-menu" className="absolute left-0 top-full hidden w-full border-t border-black/5 bg-white shadow-[0_24px_50px_rgba(0,0,0,0.08)] lg:block" onMouseEnter={openDesktopProducts}>
              <div className="site-container py-8 xl:py-10">

                <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-10 xl:grid-cols-[250px_minmax(0,1fr)] xl:gap-14">

                  {/* CATEGORÍAS */}

                  <div className="border-r border-black/10 pr-8">

                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
                      Productos
                    </p>

                    <div className="mt-4 flex flex-col gap-1">

                      {[
                {
                    id: "laminados",
                    label: "Laminados",
                },
                {
                    id: "hpl",
                    label: "HPL",
                },
                {
                    id: "adhesivos",
                    label: "Adhesivos",
                },
            ].map((group) => {
                const selected = activeProductGroup ===
                    group.id;
                return (<button key={group.id} type="button" onMouseEnter={() => setActiveProductGroup(group.id)} onFocus={() => setActiveProductGroup(group.id)} onClick={() => setActiveProductGroup(group.id)} className="group relative w-full overflow-hidden rounded-xl px-3 py-3 text-left text-sm font-medium">
                              <span className={`absolute inset-0 origin-left bg-black transition-transform duration-700 ease-out ${selected
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"}`} aria-hidden="true"/>

                              <span className={`relative z-10 transition-colors duration-300 ${selected
                        ? "text-white"
                        : "text-neutral-600 group-hover:text-white"}`}>
                                {group.label}
                              </span>
                            </button>);
            })}

                    </div>

                    <Link href="/productos" onClick={() => setProductsOpen(false)} className="mt-6 inline-flex items-center text-xs font-medium text-neutral-600 transition hover:text-black">
                      Ver todos los productos
                    </Link>

                  </div>

                  {/* SUBMENÚ */}

                  <div className="min-w-0">

                    <>

                      {activeProductGroup ===
                "laminados" && (<div key="laminados">
                          <div className="flex items-end justify-between gap-6">

                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
                                Laminados
                              </p>

                              <h3 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-neutral-950">
                                Marcas y colecciones
                              </h3>
                            </div>

                            <Link href="/productos?category=laminados" onClick={() => setProductsOpen(false)} className="shrink-0 text-xs font-medium text-neutral-600 transition hover:text-black">
                              Ver todos los laminados
                            </Link>

                          </div>

                          <div className="mt-6 grid grid-cols-[190px_minmax(0,1fr)] gap-8 xl:grid-cols-[220px_minmax(0,1fr)] xl:gap-10">

                            {/* MARCAS DE LAMINADOS */}

                            <div className="border-r border-black/10 pr-6">

                              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                Marcas
                              </p>

                              <div className="mt-3 flex flex-col gap-1">

                                {catalogLoading ? (<p className="px-3 py-3 text-sm text-neutral-600">
                                    Cargando...
                                  </p>) : catalogError ? (<p className="px-3 py-3 text-xs leading-5 text-red-600">
                                    {catalogError}
                                  </p>) : laminateBrands.length ===
                    0 ? (<p className="px-3 py-3 text-sm text-neutral-600">
                                    No hay marcas visibles.
                                  </p>) : (laminateBrands.map((brand) => {
                    const selected = activeLaminateBrand
                        ?.id ===
                        brand.id;
                    return (<button key={brand.id} type="button" onMouseEnter={() => setActiveLaminateBrandId(brand.id)} onFocus={() => setActiveLaminateBrandId(brand.id)} onClick={() => setActiveLaminateBrandId(brand.id)} className="group relative w-full overflow-hidden rounded-xl px-3 py-3 text-left text-sm font-medium">
                                          <span className={`absolute inset-0 origin-left bg-black transition-transform duration-700 ease-out ${selected
                            ? "scale-x-100"
                            : "scale-x-0 group-hover:scale-x-100"}`} aria-hidden="true"/>

                                          <span className={`relative z-10 transition-colors duration-300 ${selected
                            ? "text-white"
                            : "text-neutral-600 group-hover:text-white"}`}>
                                            {brand.name}
                                          </span>
                                        </button>);
                }))}

                              </div>

                            </div>

                            {/* COLECCIONES DE LA MARCA */}

                            <div className="min-w-0">

                              {activeLaminateBrand ? (<>

                                  <div className="flex items-end justify-between gap-6">

                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                        Colecciones
                                      </p>

                                      <h4 className="mt-2 text-xl font-medium tracking-[-0.025em] text-neutral-950">
                                        {activeLaminateBrand.name}
                                      </h4>
                                    </div>

                                    <Link href={`/productos?brand=${encodeURIComponent(activeLaminateBrand.slug)}`} onClick={() => setProductsOpen(false)} className="shrink-0 text-xs font-medium text-neutral-600 transition hover:text-black">
                                      Ver productos
                                    </Link>

                                  </div>

                                  {Array.isArray(activeLaminateBrand.collections) &&
                        activeLaminateBrand.collections
                            .length >
                            0 ? (<div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-1 xl:grid-cols-3 xl:gap-x-7">

                                      {activeLaminateBrand.collections.map((collection) => (<Link key={collection.id} href={`/productos?collection=${encodeURIComponent(collection.slug)}`} onClick={() => setProductsOpen(false)} className="group relative flex min-h-11 w-full min-w-0 items-center overflow-hidden rounded-lg px-3 py-2 text-sm">
                                            <span className="absolute inset-0 origin-left scale-x-0 bg-black transition-transform duration-700 ease-out group-hover:scale-x-100" aria-hidden="true"/>

                                            <span title={collection.name} className={`relative z-10 block min-w-0 max-w-full truncate leading-5 tracking-[-0.01em] text-neutral-600 transition-colors duration-300 group-hover:text-white ${String(collection.name ||
                                "").length > 24
                                ? "text-[12px] xl:text-[13px]"
                                : "text-sm"}`}>
                                              {collection.name}
                                            </span>

                                          </Link>))}

                                    </div>) : (<div className="mt-4 rounded-2xl border border-black/5 bg-neutral-50 px-5 py-5">

                                      <p className="text-sm text-neutral-600">
                                        Esta marca no tiene colecciones visibles por el momento.
                                      </p>

                                    </div>)}

                                </>) : (<div className="rounded-2xl border border-black/5 bg-neutral-50 px-5 py-5">

                                  <p className="text-sm text-neutral-600">
                                    Selecciona una marca para ver sus colecciones.
                                  </p>

                                </div>)}

                            </div>

                          </div>

                        </div>)}

                      {activeProductGroup ===
                "hpl" && (<div key="hpl">
                          <div className="flex items-end justify-between gap-6">

                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
                                HPL
                              </p>

                              <h3 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-neutral-950">
                                Marcas y aplicaciones
                              </h3>
                            </div>

                            <Link href="/productos?category=hpl" onClick={() => setProductsOpen(false)} className="shrink-0 text-xs font-medium text-neutral-600 transition hover:text-black">
                              Ver todos los HPL
                            </Link>

                          </div>

                          <div className="mt-6 grid grid-cols-[190px_minmax(0,1fr)] gap-8 xl:grid-cols-[220px_minmax(0,1fr)] xl:gap-10">

                            {/* MARCAS HPL */}

                            <div className="border-r border-black/10 pr-6">

                              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                Marcas
                              </p>

                              <div className="mt-3 flex flex-col gap-1">

                                <button type="button" onMouseEnter={() => setActiveHplBrand("abet")} onFocus={() => setActiveHplBrand("abet")} onClick={() => setActiveHplBrand("abet")} className="group relative w-full overflow-hidden rounded-xl px-3 py-3 text-left text-sm font-medium">
                                  <span className={`absolute inset-0 origin-left bg-black transition-transform duration-700 ease-out ${activeHplBrand ===
                    "abet"
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"}`} aria-hidden="true"/>

                                  <span className={`relative z-10 transition-colors duration-300 ${activeHplBrand ===
                    "abet"
                    ? "text-white"
                    : "text-neutral-600 group-hover:text-white"}`}>
                                    Abet Laminati
                                  </span>
                                </button>

                                <button type="button" onMouseEnter={() => setActiveHplBrand("karikal")} onFocus={() => setActiveHplBrand("karikal")} onClick={() => setActiveHplBrand("karikal")} className="group relative w-full overflow-hidden rounded-xl px-3 py-3 text-left text-sm font-medium">
                                  <span className={`absolute inset-0 origin-left bg-black transition-transform duration-700 ease-out ${activeHplBrand ===
                    "karikal"
                    ? "scale-x-100"
                    : "scale-x-0 group-hover:scale-x-100"}`} aria-hidden="true"/>

                                  <span className={`relative z-10 transition-colors duration-300 ${activeHplBrand ===
                    "karikal"
                    ? "text-white"
                    : "text-neutral-600 group-hover:text-white"}`}>
                                    Karikal
                                  </span>
                                </button>

                              </div>

                            </div>

                            {/* APLICACIONES HPL */}

                            <div className="min-w-0">

                              <>

                                {activeHplBrand ===
                    "abet" && (<div key="hpl-abet">
                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                        Abet Laminati
                                      </p>

                                      <h4 className="mt-2 text-xl font-medium tracking-[-0.025em] text-neutral-950">
                                        Aplicaciones HPL
                                      </h4>
                                    </div>

                                    <div className="mt-4 grid gap-x-5 gap-y-1 xl:grid-cols-2">

                                      {[
                        {
                            label: "Decorativos para Interior",
                            detail: "Stratificato",
                            href: "/productos?category=hpl&brand=abet-laminati&application=stratificato",
                        },
                        {
                            label: "Fachadas Ventiladas",
                            detail: "MEG",
                            href: "/productos?category=hpl&brand=abet-laminati&application=meg",
                        },
                        {
                            label: "Cubiertas de Laboratorio",
                            detail: "Labgrade",
                            href: "/productos?category=hpl&brand=abet-laminati&application=labgrade",
                        },
                    ].map((item) => (<Link key={item.href} href={item.href} onClick={() => setProductsOpen(false)} className="group relative flex min-h-14 items-center overflow-hidden rounded-xl px-4 py-3">
                                            <span className="absolute inset-0 origin-left scale-x-0 bg-black transition-transform duration-700 ease-out group-hover:scale-x-100" aria-hidden="true"/>

                                            <span className="relative z-10 min-w-0">
                                              <span className="block text-sm font-medium text-neutral-700 transition-colors duration-300 group-hover:text-white">
                                                {item.label}
                                              </span>

                                              <span className="mt-1 block text-xs text-neutral-600 transition-colors duration-300 group-hover:text-white/70">
                                                {item.detail}
                                              </span>
                                            </span>

                                            <span className="relative z-10 ml-auto text-neutral-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-white">
                                              →
                                            </span>
                                          </Link>))}

                                    </div>

                                  </div>)}

                                {activeHplBrand ===
                    "karikal" && (<div key="hpl-karikal">
                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                        Karikal
                                      </p>

                                      <h4 className="mt-2 text-xl font-medium tracking-[-0.025em] text-neutral-950">
                                        Aplicaciones HPL
                                      </h4>
                                    </div>

                                    <div className="mt-4 grid gap-x-5 gap-y-1 xl:grid-cols-2">

                                      <Link href="/productos?category=hpl&brand=karikal&application=banos" onClick={() => setProductsOpen(false)} className="group relative flex min-h-14 items-center overflow-hidden rounded-xl px-4 py-3">
                                        <span className="absolute inset-0 origin-left scale-x-0 bg-black transition-transform duration-700 ease-out group-hover:scale-x-100" aria-hidden="true"/>

                                        <span className="relative z-10 min-w-0">
                                          <span className="block text-sm font-medium text-neutral-700 transition-colors duration-300 group-hover:text-white">
                                            Paneles Fenólicos
                                          </span>

                                          <span className="mt-1 block text-xs text-neutral-600 transition-colors duration-300 group-hover:text-white/70">
                                            Baños
                                          </span>
                                        </span>

                                        <span className="relative z-10 ml-auto text-neutral-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-white">
                                          →
                                        </span>
                                      </Link>

                                    </div>

                                  </div>)}

                              </>

                            </div>

                          </div>

                        </div>)}

                      {activeProductGroup ===
                "adhesivos" && (<div key="adhesivos">
                          <div className="flex items-end justify-between gap-6">

                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
                                Adhesivos
                              </p>

                              <h3 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-neutral-950">
                                Kisafix
                              </h3>
                            </div>

                            <Link href="/productos?category=adhesivos" onClick={() => setProductsOpen(false)} className="shrink-0 text-xs font-medium text-neutral-600 transition hover:text-black">
                              Ver todos los adhesivos
                            </Link>

                          </div>

                          <div className="mt-6 grid gap-x-8 gap-y-1 sm:grid-cols-2">

                            <Link href="/productos?brand=kisafix" onClick={() => setProductsOpen(false)} className="group relative overflow-hidden rounded-xl px-4 py-4">
                              <span className="absolute inset-0 origin-left bg-neutral-50 transition-transform duration-500 ease-out group-hover:scale-x-100"/>

                              <span className="relative z-10 flex items-center justify-between gap-4">
                                <span>
                                  <span className="block text-sm font-medium text-neutral-800">
                                    Kisafix
                                  </span>

                                  <span className="mt-1 block text-xs text-neutral-600">
                                    Adhesivos profesionales para laminados y superficies
                                  </span>
                                </span>

                                <span className="text-neutral-300 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-black">
                                  →
                                </span>
                              </span>
                            </Link>

                          </div>

                        </div>)}

                    </>

                  </div>

                </div>

              </div>
            </div>)}

        </>

        {/* =====================================*

*            PANEL BUSCADOR*

*        ===================================== */}

        <>

          {searchOpen && (<div className="overflow-visible border-t border-black/5 bg-white">

              <div className="site-container py-5 sm:py-7">

                <ProductSearch allowTechnicalSearch={[
                "ADMIN",
                "VENDEDOR",
            ].includes(sessionRole)} onClose={() => setSearchOpen(false)}/>

              </div>

            </div>)}

        </>

        {/* =====================================*

*            MENÚ MÓVIL / TABLET*

*        ===================================== */}

        <>

          {menuOpen && (<div className="overflow-hidden border-t border-black/5 bg-white lg:hidden">

              <div className="site-container py-5">

                <nav className="flex flex-col">

                  {navItems.map((item) => {
                const active = isActive(item.href);
                if (item.label ===
                    "Productos") {
                    return (<div key={item.href} className="border-b border-black/5">
                            <button type="button" onClick={toggleMobileProducts} aria-expanded={mobileProductsOpen} className={`flex w-full items-center justify-between py-4 text-left text-base font-medium ${active
                            ? "text-black"
                            : "text-neutral-600"}`}>
                              <span>
                                Productos
                              </span>

                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`transition-transform duration-200 ${mobileProductsOpen
                            ? "rotate-180"
                            : ""}`}>
                                <path d="m7 9 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>

                            <>
                              {mobileProductsOpen && (<div className="overflow-hidden">
                                  <div className="pb-5">

                                    {/* =====================================
                                LAMINADOS
                                Colecciones dinámicas del catálogo
                            ===================================== */}

                                    <div className="border-b border-black/10">
                                      <button type="button" onClick={() => toggleMobileProductGroup("laminados")} aria-expanded={mobileProductGroup ===
                                "laminados"} className="flex min-h-14 w-full items-center justify-between py-3 text-left">
                                        <span>
                                          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                            Productos
                                          </span>

                                          <span className="mt-1 block text-base font-semibold text-neutral-950">
                                            Laminados
                                          </span>
                                        </span>

                                        <span className={`flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-neutral-700 transition-transform duration-200 ${mobileProductGroup ===
                                "laminados"
                                ? "rotate-180"
                                : ""}`}>
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                            <path d="m7 9 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                                          </svg>
                                        </span>
                                      </button>

                                      <>
                                        {mobileProductGroup ===
                                "laminados" && (<div className="overflow-hidden">
                                            <div className="pb-5 pt-1">

                                              <Link href="/productos?category=laminados" onClick={closeMobileNavigation} className="flex min-h-11 items-center justify-between rounded-xl bg-neutral-950 px-4 text-sm font-semibold !text-white" style={{
                                    color: "#ffffff",
                                }}>
                                                <span className="!text-white">
                                                  Ver todos los laminados
                                                </span>

                                                <span className="!text-white">
                                                  →
                                                </span>
                                              </Link>

                                              <div className="mt-5">

                                                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
                                                  Colecciones
                                                </p>

                                                {catalogLoading ? (<div className="mt-3 rounded-xl bg-neutral-50 px-4 py-4 text-sm text-neutral-600">
                                                    Cargando colecciones...
                                                  </div>) : catalogError ? (<div className="mt-3 rounded-xl bg-red-50 px-4 py-4 text-xs leading-5 text-red-600">
                                                    {catalogError}
                                                  </div>) : laminateBrands.length ===
                                    0 ? (<div className="mt-3 rounded-xl bg-neutral-50 px-4 py-4 text-sm text-neutral-600">
                                                    No hay colecciones visibles.
                                                  </div>) : (<div className="mt-3 space-y-5">

                                                    {laminateBrands.map((brand) => (<div key={brand.id}>
                                                          <div className="flex items-center justify-between gap-4 px-1">
                                                            <p className="text-xs font-semibold text-neutral-950">
                                                              {brand.name}
                                                            </p>

                                                            <Link href={`/productos?brand=${encodeURIComponent(brand.slug)}`} onClick={closeMobileNavigation} className="text-[10px] font-medium !text-neutral-600">
                                                              Ver marca
                                                            </Link>
                                                          </div>

                                                          {Array.isArray(brand.collections) &&
                                            brand.collections
                                                .length >
                                                0 ? (<div className={`mt-2 rounded-2xl border border-black/[0.07] bg-neutral-50/80 ${normalizeCatalogName(brand?.name).includes("abet")
                                                ? "max-h-[260px] overflow-x-hidden overflow-y-auto overscroll-contain sm:max-h-none sm:overflow-hidden"
                                                : "overflow-hidden"}`} style={normalizeCatalogName(brand?.name).includes("abet")
                                                ? {
                                                    WebkitOverflowScrolling: "touch",
                                                }
                                                : undefined}>

                                                              {brand.collections.map((collection, index) => (<Link key={collection.id} href={`/productos?collection=${encodeURIComponent(collection.slug)}`} onClick={closeMobileNavigation} className={`group flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm font-medium !text-neutral-700 transition hover:bg-white hover:!text-black ${index !==
                                                    brand
                                                        .collections
                                                        .length -
                                                        1
                                                    ? "border-b border-black/[0.06]"
                                                    : ""}`}>
                                                                    <span className="min-w-0 truncate">
                                                                      {collection.name}
                                                                    </span>

                                                                    <span className="shrink-0 text-neutral-300 transition-transform group-hover:translate-x-1 group-hover:text-black">
                                                                      →
                                                                    </span>
                                                                  </Link>))}

                                                            </div>) : (<p className="mt-2 rounded-xl bg-neutral-50 px-4 py-3 text-xs text-neutral-600">
                                                              Sin colecciones visibles.
                                                            </p>)}

                                                        </div>))}

                                                  </div>)}

                                              </div>

                                            </div>
                                          </div>)}
                                      </>
                                    </div>

                                    {/* =====================================
                                HPL
                            ===================================== */}

                                    <div className="border-b border-black/10">
                                      <button type="button" onClick={() => toggleMobileProductGroup("hpl")} aria-expanded={mobileProductGroup ===
                                "hpl"} className="flex min-h-14 w-full items-center justify-between py-3 text-left">
                                        <span>
                                          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                            Soluciones
                                          </span>

                                          <span className="mt-1 block text-base font-semibold text-neutral-950">
                                            HPL
                                          </span>
                                        </span>

                                        <span className={`flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-neutral-700 transition-transform duration-200 ${mobileProductGroup ===
                                "hpl"
                                ? "rotate-180"
                                : ""}`}>
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                            <path d="m7 9 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                                          </svg>
                                        </span>
                                      </button>

                                      <>
                                        {mobileProductGroup ===
                                "hpl" && (<div className="overflow-hidden">
                                            <div className="space-y-5 pb-5 pt-1">

                                              <div>
                                                <p className="px-1 text-xs font-semibold text-neutral-950">
                                                  Abet Laminati
                                                </p>

                                                <div className="mt-2 overflow-hidden rounded-2xl border border-black/[0.07] bg-neutral-50/80">
                                                  {[
                                    {
                                        label: "Cubiertas / Stratificato",
                                        href: "/productos?category=hpl&brand=abet-laminati&application=stratificato",
                                    },
                                    {
                                        label: "Fachadas Ventiladas / MEG",
                                        href: "/productos?category=hpl&brand=abet-laminati&application=meg",
                                    },
                                    {
                                        label: "Cubiertas de Laboratorio / Labgrade",
                                        href: "/productos?category=hpl&brand=abet-laminati&application=labgrade",
                                    },
                                ].map((link, index, links) => (<Link key={link.href} href={link.href} onClick={closeMobileNavigation} className={`group flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm font-medium !text-neutral-700 transition hover:bg-white hover:!text-black ${index !==
                                        links.length -
                                            1
                                        ? "border-b border-black/[0.06]"
                                        : ""}`}>
                                                        <span>
                                                          {link.label}
                                                        </span>

                                                        <span className="shrink-0 text-neutral-300 transition-transform group-hover:translate-x-1 group-hover:text-black">
                                                          →
                                                        </span>
                                                      </Link>))}
                                                </div>
                                              </div>

                                              <div>
                                                <p className="px-1 text-xs font-semibold text-neutral-950">
                                                  Karikal
                                                </p>

                                                <div className="mt-2 overflow-hidden rounded-2xl border border-black/[0.07] bg-neutral-50/80">
                                                  <Link href="/productos?category=hpl&brand=karikal&application=banos" onClick={closeMobileNavigation} className="group flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm font-medium !text-neutral-700 transition hover:bg-white hover:!text-black">
                                                    <span>
                                                      Paneles Fenólicos / Baños
                                                    </span>

                                                    <span className="shrink-0 text-neutral-300 transition-transform group-hover:translate-x-1 group-hover:text-black">
                                                      →
                                                    </span>
                                                  </Link>
                                                </div>
                                              </div>

                                              <Link href="/productos?category=hpl" onClick={closeMobileNavigation} className="flex min-h-11 items-center justify-between px-1 text-xs font-semibold !text-neutral-600">
                                                Ver todos los HPL
                                                <span>
                                                  →
                                                </span>
                                              </Link>

                                            </div>
                                          </div>)}
                                      </>
                                    </div>

                                    {/* =====================================
                                ADHESIVOS
                            ===================================== */}

                                    <div className="border-b border-black/10">
                                      <button type="button" onClick={() => toggleMobileProductGroup("adhesivos")} aria-expanded={mobileProductGroup ===
                                "adhesivos"} className="flex min-h-14 w-full items-center justify-between py-3 text-left">
                                        <span>
                                          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                            Complementos
                                          </span>

                                          <span className="mt-1 block text-base font-semibold text-neutral-950">
                                            Adhesivos
                                          </span>
                                        </span>

                                        <span className={`flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-neutral-700 transition-transform duration-200 ${mobileProductGroup ===
                                "adhesivos"
                                ? "rotate-180"
                                : ""}`}>
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                            <path d="m7 9 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                                          </svg>
                                        </span>
                                      </button>

                                      <>
                                        {mobileProductGroup ===
                                "adhesivos" && (<div className="overflow-hidden">
                                            <div className="space-y-2 pb-5 pt-1">

                                              <Link href="/productos?brand=kisafix" onClick={closeMobileNavigation} className="group flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-black/[0.07] bg-neutral-50/80 px-4 py-3 text-sm font-medium !text-neutral-700 transition hover:bg-white hover:!text-black">
                                                <span>
                                                  Kisafix
                                                </span>

                                                <span className="text-neutral-300 transition-transform group-hover:translate-x-1 group-hover:text-black">
                                                  →
                                                </span>
                                              </Link>

                                              <Link href="/productos?category=adhesivos" onClick={closeMobileNavigation} className="flex min-h-11 items-center justify-between px-1 text-xs font-semibold !text-neutral-600">
                                                Ver todos los adhesivos
                                                <span>
                                                  →
                                                </span>
                                              </Link>

                                            </div>
                                          </div>)}
                                      </>
                                    </div>

                                    <Link href="/productos" onClick={closeMobileNavigation} className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-black px-4 text-sm font-semibold !text-white" style={{
                                color: "#ffffff",
                            }}>
                                      <span className="!text-white">
                                        Ver todos los productos
                                      </span>
                                    </Link>

                                  </div>
                                </div>)}
                            </>
                          </div>);
                }
                return (<Link key={item.href} href={item.href} onClick={closeMobileNavigation} className={`flex items-center justify-between border-b border-black/5 py-4 text-base font-medium ${active
                        ? "!text-black"
                        : "!text-neutral-600"}`}>
                          <span>
                            {item.label}
                          </span>

                          <span className="text-neutral-600">
                            →
                          </span>
                        </Link>);
            })}

                </nav>

                <div className="mt-6 grid grid-cols-2 gap-3">

                  {sessionUser ? (<Link href={accountHref} aria-label={accountAriaLabel} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-4 transition hover:bg-neutral-50">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold uppercase leading-none tracking-[0.06em] ${sessionRole === "VENDEDOR"
                    ? "bg-black text-white"
                    : "border border-black/10 bg-white"}`} style={sessionRole === "VENDEDOR"
                    ? undefined
                    : { color: "#171717" }}>
                        {userAvatarUrl ? (<img src={userAvatarUrl} alt={userDisplayName || "Foto de perfil"} className="h-full w-full object-cover"/>) : (userInitials)}
                      </span>

                      {sessionRole === "VENDEDOR" ? (<span className="min-w-0 truncate text-sm font-medium text-neutral-800">
                          {userDisplayName || "Vendedor"}
                        </span>) : null}
                    </Link>) : (<Link href="/login" className="flex min-h-12 items-center justify-center rounded-xl border border-black/10 px-4 text-sm font-medium !text-neutral-950">
                      Ingresar
                    </Link>)}

                  <Link href="/carrito" aria-label={cartAriaLabel} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-black px-4 text-sm font-medium !text-white">

                    <svg className="!text-white" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">

                      <path d="M4 6H6L8 16H18L20 9H7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>

                      <circle cx="9" cy="20" r="1" fill="currentColor"/>

                      <circle cx="17" cy="20" r="1" fill="currentColor"/>

                    </svg>

                    <span className="!text-white">

                      Carrito

                    </span>

                    {totalProducts >
                0 && (<span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-black">

                        {totalProducts}

                      </span>)}

                  </Link>

                </div>

                {!sessionUser && (<Link href="/registro" className="mt-3 flex min-h-12 items-center justify-between rounded-xl border border-[#8b6d52]/20 bg-[#f7f2ec] px-4 text-sm font-medium !text-neutral-800 transition hover:bg-[#f1e9e0]">
                    <span>
                      Crear una cuenta
                    </span>

                    <span className="text-[#8b6d52]">
                      →
                    </span>
                  </Link>)}

              </div>

            </div>)}

        </>

      </header>

      {!isAdminArea && !pathname?.startsWith("/gerencia") && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[35] select-none text-[#8f6a31]/50"
        >
          <span className="absolute right-0.5 top-[18%] -rotate-12 text-[22px] leading-none opacity-80 sm:right-4 sm:text-3xl xl:right-12 xl:text-4xl">✦</span>
          <span className="absolute right-1 top-[calc(18%+26px)] text-[8px] leading-none opacity-70 sm:right-2 sm:top-[calc(18%+34px)] sm:text-[11px] xl:right-8">✦</span>
          <span className="absolute left-0.5 top-[59%] rotate-12 text-lg leading-none opacity-75 sm:left-4 sm:text-2xl xl:left-12 xl:text-3xl">✦</span>
          <span className="absolute left-1 top-[calc(59%+22px)] text-[8px] leading-none opacity-65 sm:left-2 sm:top-[calc(59%+30px)] sm:text-[10px] xl:left-8">✦</span>
          <span className="absolute left-0.5 top-[25%] -rotate-12 text-[9px] opacity-75 sm:left-5 sm:text-sm xl:left-15">✦</span>
          <span className="absolute left-1 top-[29%] hidden text-[9px] opacity-60 sm:left-2 sm:block xl:left-9">✦</span>
          <span className="absolute right-0.5 top-[43%] rotate-12 text-[9px] opacity-75 sm:right-5 sm:text-sm xl:right-16">✦</span>
          <span className="absolute right-1 top-[48%] hidden text-[10px] opacity-50 sm:right-2 sm:block xl:right-9">✦</span>
          <span className="absolute right-0.5 top-[75%] -rotate-12 text-base leading-none opacity-70 sm:right-4 sm:text-2xl xl:right-12 xl:text-3xl">✦</span>
          <span className="absolute right-1 top-[calc(75%+21px)] hidden text-[9px] leading-none opacity-60 sm:right-2 sm:top-[calc(75%+30px)] sm:block xl:right-7">✦</span>
          <span className="absolute left-0.5 top-[82%] text-[9px] opacity-60 sm:left-5 sm:text-xs xl:left-16">✦</span>
        </div>
      )}

      {!isStaffSession && !isAdminArea && (
        <header className="sticky top-0 z-50 border-b border-black/5 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
          <div className="site-container flex min-h-14 items-center justify-between gap-4">
            <Link href="/" onClick={closeMobileNavigation}>
              <Image
                src="/images/logo-laminati-world.png"
                alt="Laminati World"
                width={600}
                height={180}
                sizes="125px"
                className="h-auto w-[125px]"
              />
            </Link>

            <button
              type="button"
              onClick={toggleSearch}
              aria-expanded={searchOpen}
              aria-controls={searchOpen ? "mobile-product-search" : undefined}
              className="flex min-h-11 items-center gap-2 rounded-full border border-black/10 px-3 text-neutral-800"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7"/>
                <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
              </svg>
              <span className="text-xs font-medium">Buscar</span>
            </button>
          </div>
        </header>
      )}

      {/* =====================================
          ACCIONES STAFF RESPONSIVE PERSISTENTES
          ADMIN / VENDEDOR también en "Ver tienda".
          Buscar · Notificaciones · Menú.
      ===================================== */}
      {isStaffSession && !isAdminArea && (
        <div className="fixed right-3 top-[calc(10px+env(safe-area-inset-top))] z-[94] flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true);
              setMenuOpen(false);
              setProductsOpen(false);
              setAccountMenuOpen(false);
            }}
            aria-label="Buscar productos"
            aria-expanded={searchOpen}
            title="Buscar productos"
            className={`flex h-10 w-10 items-center justify-center rounded-full border bg-white transition-all duration-200 ${
              searchOpen
                ? "border-black bg-black !text-white shadow-[0_8px_24px_rgba(0,0,0,.12)]"
                : "border-black/10 !text-neutral-900 shadow-[0_4px_14px_rgba(0,0,0,.05)] hover:border-black hover:bg-black hover:!text-white"
            }`}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="10.5"
                cy="10.5"
                r="5.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="m15 15 4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <AdminNotificationCenter />

          <button
            type="button"
            onClick={() => {
              setMenuOpen(true);
              setSearchOpen(false);
              setProductsOpen(false);
              setAccountMenuOpen(false);
            }}
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            title="Menú"
            className={`flex h-10 w-10 items-center justify-center rounded-full border bg-white transition-all duration-200 ${
              menuOpen
                ? "border-black bg-black !text-white shadow-[0_8px_24px_rgba(0,0,0,.12)]"
                : "border-black/10 !text-neutral-900 shadow-[0_4px_14px_rgba(0,0,0,.05)] hover:border-black hover:bg-black hover:!text-white"
            }`}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* =====================================
          TAB BAR RESPONSIVE
          Solo visible bajo lg.
          Desktop/tablet grande se mantiene intacto.
      ===================================== */}

      {!isAdminArea && (
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] px-2 min-[360px]:px-3 pb-[calc(10px+env(safe-area-inset-bottom))] lg:hidden"
      >
        <nav aria-label="Navegación móvil" className="pointer-events-auto mx-auto flex max-w-[520px] items-center justify-between gap-0.5 rounded-[26px] border border-white/25 bg-holiday-red p-1.5 shadow-[0_18px_55px_rgba(0,0,0,0.16)] backdrop-blur-xl min-[360px]:gap-1 min-[360px]:p-2">

          <Link
            href="/"
            onClick={closeMobileNavigation}
            aria-label="Inicio"
            className={`flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] transition [&_svg]:size-8 [&_svg]:rounded-xl [&_svg]:p-1 ${
              !searchOpen && !menuOpen && isActive("/")
                ? "!text-white [&_svg]:bg-white [&_svg]:text-holiday-red"
                : "!text-white"
            }`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3.5 10.5 12 3l8.5 7.5V21h-6v-6h-5v6h-6V10.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
            </svg>
            <span className="text-[9px] font-medium leading-none min-[360px]:text-[10px]">Inicio</span>
          </Link>

          <Link
            href="/productos"
            onClick={closeMobileNavigation}
            aria-label="Productos"
            className={`flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] transition [&_svg]:size-8 [&_svg]:rounded-xl [&_svg]:p-1 ${
              !searchOpen && !menuOpen && isActive("/productos")
                ? "!text-white [&_svg]:bg-white [&_svg]:text-holiday-red"
                : "!text-white"
            }`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
              <path d="m4 12 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
            </svg>
            <span className="text-[9px] font-medium leading-none min-[360px]:text-[10px]">Productos</span>
          </Link>

          {WHATSAPP_NUMBER ? (
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              onClick={handleMobileWhatsAppClick}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contactar por WhatsApp"
              className="flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[18px] !text-white transition"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 32 32"
                className="text-[#25D366]"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M19.11 17.37c-.26-.13-1.54-.76-1.78-.85-.24-.09-.41-.13-.59.13-.17.26-.67.85-.82 1.02-.15.17-.3.2-.56.07-.26-.13-1.1-.41-2.1-1.29-.78-.69-1.3-1.54-1.45-1.8-.15-.26-.02-.4.11-.53.12-.12.26-.3.39-.46.13-.15.17-.26.26-.43.09-.17.04-.33-.02-.46-.07-.13-.59-1.41-.8-1.93-.21-.51-.43-.44-.59-.45h-.5c-.17 0-.46.07-.69.33-.24.26-.91.89-.91 2.17s.93 2.52 1.06 2.69c.13.17 1.83 2.79 4.43 3.91.62.27 1.1.43 1.48.55.62.2 1.19.17 1.64.1.5-.07 1.54-.63 1.76-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.17-.5-.3Z" />
                <path d="M16.03 3C8.84 3 3 8.75 3 15.84c0 2.26.6 4.47 1.74 6.41L3 29l6.93-1.8a13.1 13.1 0 0 0 6.1 1.5h.01C23.22 28.7 29 22.95 29 15.86 29 8.76 23.22 3 16.03 3Zm0 23.53h-.01a10.9 10.9 0 0 1-5.56-1.52l-.4-.24-4.11 1.07 1.1-3.96-.26-.41a10.56 10.56 0 0 1-1.65-5.63c0-5.89 4.89-10.68 10.9-10.68 2.91 0 5.64 1.12 7.69 3.14a10.5 10.5 0 0 1 3.19 7.55c0 5.89-4.89 10.68-10.89 10.68Z" />
              </svg>
              <span className="text-[9px] font-medium leading-none min-[360px]:text-[10px]">WhatsApp</span>
              </a>
          ) : null}

          <Link
            href="/carrito"
            onClick={closeMobileNavigation}
            aria-label={cartAriaLabel}
            aria-current={pathname === "/carrito" ? "page" : undefined}
            className={`relative flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] transition [&_svg]:h-8 [&_svg]:w-9 [&_svg]:rounded-xl [&_svg]:p-1 ${
              !searchOpen && !menuOpen && isActive("/carrito")
                ? "!text-white [&_svg]:bg-white [&_svg]:text-holiday-red"
                : "!text-white"
            }`}
          >
            <span className="relative">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 6h2l2 10h10l2-7H7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="9" cy="20" r="1" fill="currentColor"/>
                <circle cx="17" cy="20" r="1" fill="currentColor"/>
              </svg>

              {totalProducts > 0 && (
                <span aria-hidden="true" className="absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-green-700 px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-holiday-red">
                  {totalProducts}
                </span>
              )}
            </span>
            <span className="text-[9px] font-medium leading-none min-[360px]:text-[10px]">Carrito</span>
          </Link>

{!isStaffSession && (
          <button
            type="button"
            onClick={() => {
              setMenuOpen((current) => !current);
              setSearchOpen(false);
              setProductsOpen(false);
              setAccountMenuOpen(false);
            }}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "mobile-navigation-menu" : undefined}
            className={`flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] transition [&_svg]:size-8 [&_svg]:rounded-xl [&_svg]:p-1 ${
              menuOpen
                ? "!text-white [&_svg]:bg-white [&_svg]:text-holiday-red"
                : "!text-white"
            }`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
            </svg>
            <span className="text-[9px] font-medium leading-none min-[360px]:text-[10px]">Menú</span>
          </button>
          )}

        </nav>
      </div>
      )}

      {/* =====================================
          BUSCADOR RESPONSIVE
      ===================================== */}

      {searchOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Cerrar buscador"
            onClick={() => setSearchOpen(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <section id="mobile-product-search" className="absolute inset-x-0 top-0 max-h-[82dvh] overflow-y-auto overscroll-contain rounded-b-[30px] bg-white pt-[env(safe-area-inset-top)] shadow-[0_24px_70px_rgba(0,0,0,0.20)] motion-safe:animate-[mobile-search-enter_320ms_cubic-bezier(0.22,1,0.36,1)_both]">
            <div className="sticky top-0 z-10 border-b border-black/[0.06] bg-white/95 px-5 pb-4 pt-3 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-2">
                  <Image
                    src="/icons/icon-192.png"
                    alt="Laminati World"
                    width={36}
                    height={36}
                    className="shrink-0"
                  />
                  <h2 className="text-xl font-semibold tracking-[-0.03em] text-neutral-950">
                    Buscar productos
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Cerrar buscador"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-2xl font-light text-neutral-700"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="px-5 py-5">
              <ProductSearch
                allowTechnicalSearch={[
                  "ADMIN",
                  "VENDEDOR",
                ].includes(sessionRole)}
                onClose={() => setSearchOpen(false)}
              />
            </div>
          </section>
        </div>
      )}

      {/* =====================================
          MENÚ RESPONSIVE / BOTTOM SHEET
      ===================================== */}

      {menuOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <section
            id="mobile-navigation-menu"
            aria-label="Menú principal"
            className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-[30px] bg-white pb-[calc(98px+env(safe-area-inset-bottom))] shadow-[0_-24px_70px_rgba(0,0,0,0.22)] motion-safe:animate-[mobile-menu-enter_320ms_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            <div className="sticky top-0 z-10 border-b border-black/[0.06] bg-white/95 px-5 pb-4 pt-3 backdrop-blur-xl">
              <div className="mx-auto h-1.5 w-12 rounded-full bg-neutral-300" />

              <div className="mt-5 flex items-center justify-between gap-4">
                <Link
                  href="/"
                  onClick={closeMobileNavigation}
                  aria-label="Ir al inicio"
                  className="flex items-center"
                >
                  <Image
                    src="/images/logo-laminati-world.png"
                    alt="Laminati World"
                    width={600}
                    height={180}
                    sizes="160px"
                    className="h-auto w-[155px] object-contain"
                  />
                </Link>

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-2xl font-light text-neutral-700"
                >
                  ×
                </button>
              </div>
            </div>

            <nav className="px-5 py-3">
              {navItems.map((item) => {
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobileNavigation}
                    className={`group flex min-h-[58px] items-center justify-between border-b border-black/[0.07] px-1 text-[15px] font-medium transition ${
                      active
                        ? "!text-black"
                        : "!text-neutral-700"
                    }`}
                  >
                    <span className="flex items-center gap-3.5">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        active
                          ? "bg-black text-white"
                          : "bg-neutral-100 text-neutral-700"
                      }`}>
                        {item.label === "Inicio" ? (
                          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M3.5 10.5 12 3l8.5 7.5V21h-6v-6h-5v6h-6V10.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                          </svg>
                        ) : item.label === "Productos" ? (
                          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                            <path d="m4 12 8 4.5 8-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                          </svg>
                        ) : item.label === "Proyectos" ? (
                          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M5 20h14M7 20V7l5-3 5 3v13M9.5 10h5M9.5 13h5M9.5 16h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        ) : item.label === "Contacto" ? (
                          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M4 5h16v14H4V5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                            <path d="m5 6 7 6 7-6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
                          </svg>
                        ) : (
                          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7"/>
                            <path d="M12 10v6M12 7.5h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
                          </svg>
                        )}
                      </span>

                      <span>{item.label}</span>
                    </span>

                    <span className="text-xl text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-black">
                      ›
                    </span>
                  </Link>
                );
              })}

              <Link
                href="/carrito"
                onClick={closeMobileNavigation}
                className="group flex min-h-[58px] items-center justify-between border-b border-black/[0.07] px-1 text-[15px] font-medium !text-neutral-700"
              >
                <span className="flex items-center gap-3.5">
                  <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M4 6h2l2 10h10l2-7H7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="9" cy="20" r="1" fill="currentColor"/>
                      <circle cx="17" cy="20" r="1" fill="currentColor"/>
                    </svg>
                  </span>

                  <span>Carrito</span>
                </span>

                <span className="flex items-center gap-2">
                  {totalProducts > 0 && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-black px-1.5 text-[10px] font-semibold text-white">
                      {totalProducts}
                    </span>
                  )}
                  <span className="text-xl text-neutral-300">›</span>
                </span>
              </Link>
            </nav>

            <div className="px-5 pt-4">
              {sessionUser ? (
                <Link
                  href={accountHref}
                  onClick={closeMobileNavigation}
                  aria-label={accountAriaLabel}
                  className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-holiday-pine px-5 text-sm font-semibold !text-white hover:bg-holiday-pine-hover"
                >
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-white/15 text-[10px] font-semibold uppercase text-white">
                    {userAvatarUrl ? (
                      <img
                        src={userAvatarUrl}
                        alt={userDisplayName || "Foto de perfil"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      userInitials
                    )}
                  </span>

                  <span className="truncate">
                    {userDisplayName || "Mi cuenta"}
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={closeMobileNavigation}
                    className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-holiday-pine px-5 text-sm font-semibold !text-white hover:bg-holiday-pine-hover"
                  >
                    Ingresar
                  </Link>

                  <Link
                    href="/registro"
                    onClick={closeMobileNavigation}
                    className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl border border-black/10 bg-white px-5 text-sm font-semibold !text-neutral-900"
                  >
                    Crear cuenta
                  </Link>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* FONDO AL ABRIR BUSCADOR */}

      <>

        {searchOpen && (<button type="button" aria-label="Cerrar buscador" onClick={() => setSearchOpen(false)} className="fixed inset-0 z-40 hidden bg-black/15 backdrop-blur-[1px] lg:block"/>)}

      </>

    </>);
}

