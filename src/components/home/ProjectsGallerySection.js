"use client";

import Image from "next/image";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  getPublicProjects,
} from "@/services/publicProjects.service";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1800&q=88";

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path
        d="M7 17 17 7M9 7h8v8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProjectTile({
  project,
  className = "",
}) {
  if (!project) {
    return null;
  }

  const image =
    project.cover_image_url ||
    FALLBACK_IMAGE;

  return (
    <article
      className={`group relative overflow-hidden rounded-[1.5rem] bg-neutral-200 ${className}`}
    >
      <Link
        href={`/proyectos/${project.slug}`}
        aria-label={`Ver proyecto ${project.title}`}
        className="absolute inset-0 z-10"
      />

      <Image
        src={image}
        alt={project.title || "Proyecto Laminati"}
        fill
        sizes="(max-width: 767px) 80vw, (max-width: 1023px) 40vw, 30vw"
        unoptimized={!image.startsWith("/") && !image.startsWith("https://contained-rack-ctv164ff-h.t3.storageapi.dev/projects/")}
        loading="lazy"
        fetchPriority="low"
        decoding="async"
        className="
          absolute
          inset-0
          h-full
          w-full
          object-cover
          transition-transform
          duration-700
          ease-out
          group-hover:scale-[1.035]
        "
      />

      <div
        className="
          absolute
          inset-0
          bg-gradient-to-t
          from-black/65
          via-black/[0.08]
          to-transparent
        "
      />

      <div
        className="
          absolute
          right-4
          top-4
          z-20
          flex
          h-11
          w-11
          items-center
          justify-center
          rounded-full
          bg-white
          text-neutral-900
          shadow-sm
          transition
          duration-300
          group-hover:scale-105
          group-hover:bg-black
          group-hover:text-white
        "
      >
        <ArrowIcon />
      </div>

      <div
        className="
          absolute
          inset-x-0
          bottom-0
          z-[5]
          px-5
          pb-5
          text-white
          sm:px-6
          sm:pb-6
        "
      >
        <span className="mb-3 block h-px w-8 bg-white/80" />

        <h3
          className="
            text-[1.2rem]
            font-semibold
            leading-tight
            tracking-[-0.035em]
            sm:text-[1.35rem]
          "
        >
          {project.title}
        </h3>

        <p
          className="
            mt-1.5
            line-clamp-1
            text-xs
            leading-5
            text-white/90
          "
        >
          {project.category ||
            project.short_description ||
            "Proyecto Laminati"}
        </p>
      </div>
    </article>
  );
}

function LoadingTile({
  className = "",
}) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-[1.5rem] bg-black/[0.06] motion-safe:animate-pulse ${className}`}
    />
  );
}

export default function ProjectsGallerySection() {
  const [
    projects,
    setProjects,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  useEffect(() => {
    let active =
      true;

    const load =
      async () => {
        try {
          setLoading(true);
          setError("");

          const response =
            await getPublicProjects({
              home: true,
              limit: 5,
            });

          if (!active) {
            return;
          }

          setProjects(
            Array.isArray(
              response?.projects
            )
              ? response.projects
              : []
          );
        } catch (loadError) {
          if (!active) {
            return;
          }

          setError(
            loadError?.message ||
              "No fue posible cargar los proyectos."
          );
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

    load();

    return () => {
      active =
        false;
    };
  }, []);

  const visibleProjects =
    useMemo(
      () =>
        [...projects]
          .sort(
            (a, b) =>
              Number(
                a?.home_sort_order ||
                0
              ) -
              Number(
                b?.home_sort_order ||
                0
              )
          )
          .slice(0, 5),
      [
        projects,
      ]
    );

  return (
    <section aria-labelledby="galeria-proyectos"
      className="bg-white py-16 sm:py-20 lg:py-24"
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "720px",
      }}
    >
      <div className="site-container">
        <div
          className="
            mb-8
            flex
            flex-col
            gap-5
            md:flex-row
            md:items-end
            md:justify-between
            lg:mb-10
          "
        >
          <div>
            <p
              className="
                text-[10px]
                font-semibold
                uppercase
                tracking-[0.28em]
                text-neutral-500
              "
            >
              Proyectos
            </p>

            <h2 id="galeria-proyectos"
              className="
                mt-3
                home-section-title
              "
            >
              Galería de proyectos
            </h2>

            <p
              className="
                mt-3
                max-w-2xl
                text-sm
                leading-6
                text-neutral-500
                sm:text-base
              "
            >
              Inspiraciones reales y aplicaciones de los materiales Laminati
              en proyectos de arquitectura y diseño interior.
            </p>
          </div>

          <Link
            href="/proyectos"
            className="
              inline-flex
              min-h-11
              items-center
              gap-3
              text-sm
              font-medium
              text-neutral-900
              transition
              hover:gap-4
            "
          >
            <span>
              Ver todos los proyectos
            </span>

            <span>
              →
            </span>
          </Link>
        </div>

        {error ? (
          <div
            className="
              rounded-2xl
              border
              border-red-200
              bg-red-50
              px-5
              py-4
              text-sm
              text-red-700
            "
          >
            {error}
          </div>
        ) : null}

        {loading && <p role="status" className="sr-only">Cargando proyectos</p>}

        {/* MOBILE · carrusel */}
        <div
          className="
            -mx-4
            overflow-x-auto
            px-4
            pb-3
            sm:-mx-6
            sm:px-6
            lg:hidden
            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden
          "
        >
          <div className="flex snap-x snap-mandatory gap-3">
            {loading
              ? Array.from({
                  length: 4,
                }).map(
                  (
                    _,
                    index
                  ) => (
                    <LoadingTile
                      key={index}
                      className="
                        h-[420px]
                        w-[82vw]
                        min-w-[82vw]
                        snap-start
                        sm:h-[460px]
                        sm:w-[47vw]
                        sm:min-w-[47vw]
                      "
                    />
                  )
                )
              : visibleProjects.map(
                  (
                    project
                  ) => (
                    <ProjectTile
                      key={
                        project.id
                      }
                      project={
                        project
                      }
                      className="
                        h-[420px]
                        w-[82vw]
                        min-w-[82vw]
                        snap-start
                        sm:h-[460px]
                        sm:w-[47vw]
                        sm:min-w-[47vw]
                      "
                    />
                  )
                )}
          </div>
        </div>

        {/* DESKTOP · mosaico */}
        <div
          className="
            hidden
            min-h-[640px]
            grid-cols-[0.92fr_0.88fr_0.92fr]
            grid-rows-2
            gap-3
            lg:grid
            xl:min-h-[700px]
          "
        >
          {loading ? (
            <>
              <LoadingTile className="row-span-2" />
              <LoadingTile />
              <LoadingTile />
              <LoadingTile />
              <LoadingTile />
            </>
          ) : (
            <>
              <ProjectTile
                project={
                  visibleProjects[0]
                }
                className="row-span-2"
              />

              <ProjectTile
                project={
                  visibleProjects[1]
                }
              />

              <ProjectTile
                project={
                  visibleProjects[2]
                }
              />

              <ProjectTile
                project={
                  visibleProjects[3]
                }
              />

              <ProjectTile
                project={
                  visibleProjects[4]
                }
              />
            </>
          )}
        </div>

        {!loading &&
        !error &&
        visibleProjects.length ===
          0 ? (
          <div
            className="
              flex
              min-h-[280px]
              items-center
              justify-center
              rounded-[1.5rem]
              border
              border-dashed
              border-black/10
              bg-neutral-50
              px-6
              text-center
            "
          >
            <p className="text-sm text-neutral-500">
              Aún no hay proyectos publicados.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
