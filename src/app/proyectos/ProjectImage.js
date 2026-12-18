import Image from "next/image";

export default function ProjectImage({ src, ...props }) {
  const optimizable =
    (src.startsWith("/") && !src.startsWith("//")) ||
    src.startsWith("https://contained-rack-ctv164ff-h.t3.storageapi.dev/projects/") ||
    src.startsWith("https://contained-rack-ctv164ff-h.t3.storageapi.dev/products/") ||
    src.startsWith("https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?");

  return <Image src={src} unoptimized={!optimizable} {...props} />;
}
