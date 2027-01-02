import { coverUrl, mediaUrl } from "@/lib/media/rules";

/** A small view of a picture or video. The words beside it say what it is, so `alt` can stay empty. */
export function Thumb({ file, film = file.film, alt = "", ratio = "4x3", w = 320, className = "" }) {
  const look = `w-full bg-soft object-cover ${ratio === "1x1" ? "aspect-square" : "aspect-4/3"} ${className}`;
  const still = film && coverUrl(file, 640);
  if (film && !still) return <video src={`${mediaUrl(file.id, { v: file.v })}#t=0.1`} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} tabIndex={-1} preload="metadata" muted playsInline className={look} />;
  // eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route
  return <img src={still || mediaUrl(file.id, { w, ratio, v: file.v })} alt={alt} loading="lazy" className={look} />;
}
