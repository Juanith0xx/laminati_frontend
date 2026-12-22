"use client";

import { useState, useSyncExternalStore } from "react";

const likeEvent = "laminati:product-like";

function subscribe(callback) {
  window.addEventListener(likeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(likeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

const actionClass = "inline-flex h-10 w-full min-w-0 items-center justify-center rounded-full border border-neutral-200 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-800";

export function shareDescription(product) {
  const text = String(product?.short_description || product?.meta_description || product?.description || "")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return (text.length > 160 ? text.slice(0, 159).trimEnd() + "…" : text) + "\n";
}

export default function ProductCardActions({ product, slug, name, sharePath, onWhatsApp, onFacebook, onInstagram }) {
  const storageKey = `laminati:liked:${slug}`;
  const liked = useSyncExternalStore(subscribe, () => {
    try {
      return localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  }, () => false);
  const [sessionLike, setSessionLike] = useState(null);
  const [feedback, setFeedback] = useState("");
  const pressed = sessionLike ?? liked;
  const url = `https://laminati.cl${sharePath || `/productos/${encodeURIComponent(slug)}`}`;

  const [showPhoto, setShowPhoto] = useState(false);
  const imageId = product?.primary_image?.id || product?.images?.[0]?.id;
  const photo = imageId && `/media/productos/${encodeURIComponent(imageId)}/share.jpg`;
  const shareUrl = sharePath ? url : `${url}?share=1`;
  const message = `${name}\n${shareDescription(product)}${shareUrl}`;

  const openWhatsApp = async (event) => {
    if (!photo) {
      if (onWhatsApp) {
        event.preventDefault();
        onWhatsApp(shareUrl);
      }
      return;
    }
    event.preventDefault();
    setFeedback("");
    setShowPhoto(true);
    if (!navigator.share || !navigator.canShare) return;
    try {
      const response = await fetch(photo);
      if (!response.ok || response.headers.get("content-type") !== "image/jpeg") return;
      const files = [new File([await response.blob()], `${slug}.jpg`, { type: "image/jpeg" })];
      const data = { files, text: message };
      if (navigator.canShare(data)) {
        await navigator.share(data);
        setShowPhoto(false);
      }
    } catch (error) {
      if (error.name === "AbortError") setShowPhoto(false);
    }
  };

  const copyPhoto = async () => {
    try {
      const png = fetch(photo).then(async (response) => {
        const bitmap = await createImageBitmap(await response.blob());
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
        return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      setFeedback("Foto copiada. Pégala en el chat de WhatsApp.");
    } catch {
      setFeedback("No se pudo copiar. Descarga la foto para adjuntarla.");
    }
  };

  const toggleLike = () => {
    try {
      if (pressed) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, "1");
      window.dispatchEvent(new Event(likeEvent));
    } catch {
      setSessionLike(!pressed);
    }
  };

  const handleShareLink = (handler) => handler && ((event) => {
    event.preventDefault();
    handler();
  });

  const shareForInstagram = async () => {
    setFeedback("");
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text: shareDescription(product).trim(), url });
      } else {
        await navigator.clipboard.writeText(url);
        setFeedback("Enlace copiado");
      }
    } catch (error) {
      if (error.name !== "AbortError") setFeedback("No se pudo compartir");
    }
  };

  return (
    <div className="mt-3">
      <div className="grid max-w-44 grid-cols-4 gap-1" role="group" aria-label={`Acciones de ${name}`}>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" onClick={openWhatsApp} className={`${actionClass} !text-green-700`} aria-label="Compartir por WhatsApp" title="Compartir por WhatsApp">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4"><path d="M12.04 2C6.52 2 2.03 6.48 2.03 12c0 1.76.46 3.49 1.34 5.01L2 22l5.12-1.34A9.95 9.95 0 0 0 12.04 22C17.55 22 22 17.52 22 12S17.55 2 12.04 2Zm0 18.18a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.04.8.81-2.96-.2-.31A8.19 8.19 0 0 1 3.87 12a8.18 8.18 0 1 1 8.17 8.18Zm4.49-6.13c-.25-.13-1.46-.72-1.69-.8-.23-.09-.4-.13-.57.12-.17.25-.65.8-.8.97-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.71-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.57-1.38-.78-1.89-.21-.5-.42-.43-.57-.44h-.49c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.13.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.52.6.19 1.15.16 1.58.1.48-.07 1.46-.6 1.67-1.17.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.28Z" /></svg>
        </a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" onClick={handleShareLink(onFacebook)} className={`${actionClass} !text-blue-700`} aria-label="Compartir por Facebook" title="Compartir por Facebook">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4"><path d="M13.5 22v-9h3l.5-3.5h-3.5V7.3c0-1.01.28-1.7 1.74-1.7H17V2.47c-.31-.04-1.39-.13-2.65-.13-2.62 0-4.42 1.6-4.42 4.54V9.5H7v3.5h2.93v9h3.57Z" /></svg>
        </a>
        <button type="button" className={`${actionClass} text-pink-700`} onClick={onInstagram || shareForInstagram} aria-label="Compartir enlace o copiar para Instagram" title="Compartir enlace o copiar para Instagram">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="17" cy="7" r="1" /></svg>
        </button>
        <button type="button" className={`${actionClass} ${pressed ? "border-blue-200 bg-blue-50 text-blue-700" : "text-neutral-700"}`} onClick={toggleLike} aria-label="Me gusta" aria-pressed={pressed} title={pressed ? "Quitar me gusta" : "Me gusta"}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill={pressed ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" className="size-4">
            <rect x="3" y="10" width="4" height="10" rx="1" />
            <path d="M7 10l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2.4l-1.3 7A2 2 0 0 1 16.7 20H7z" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {showPhoto && photo && (
        <div className="mt-2 flex max-w-44 flex-col gap-2 rounded-xl border border-neutral-200 p-2 text-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={name} className="h-24 w-full object-contain" />
          <button type="button" className="underline" onClick={copyPhoto}>Copiar foto</button>
          <a className="text-center underline" href={photo} download={`${slug}.jpg`}>Descargar foto</a>
          <a className="rounded-lg bg-green-700 p-2 text-center text-white" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" onClick={handleShareLink(onWhatsApp && (() => onWhatsApp(shareUrl)))}>Abrir WhatsApp con texto y enlace</a>
          <button type="button" onClick={() => { setShowPhoto(false); setFeedback(""); }}>Cerrar</button>
        </div>
      )}
      {feedback && <p role="status" className="mt-1 text-xs text-neutral-600">{feedback}</p>}
    </div>
  );
}
