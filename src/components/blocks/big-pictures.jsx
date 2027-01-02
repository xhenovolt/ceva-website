"use client";

import { useRef, useState } from "react";

/** All about the picture behind a link, with the small one that is on the page already, to look at while the large one loads. */
function big(link) {
  const { alt, caption, about, w, h, linked } = link.dataset;
  const small = link.parentElement.querySelector("img");
  const sizes = linked ? undefined : [640, 1280, 1920].map((width) => `${link.href.replace("w=1920", `w=${width}`)} ${width}w`).join(", ");
  return { src: link.href, sizes, alt, caption, about, style: { "--shape": w / h, "--most": w > 100 ? `${w}px` : "100%", backgroundImage: small?.complete && small.naturalWidth ? `url("${small.currentSrc}")` : undefined } };
}

/** Lets visitors see the pictures of a gallery large, one after another. Without scripts, the links open the pictures themselves. */
export function BigPictures({ children }) {
  const box = useRef(null), dialog = useRef(null), touch = useRef(null);
  const [now, setNow] = useState(null);
  const links = () => [...box.current.querySelectorAll("a[data-big]")];
  const show = (at) => { const all = links(), n = (at + all.length) % all.length; setNow({ at: n, of: all.length, ...big(all[n]) }); };

  function press(event) {
    const link = event.target.closest?.("a[data-big]");
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    show(links().indexOf(link));
    dialog.current.showModal();
  }
  function keys(event) {
    if (event.key === "ArrowRight") show(now.at + 1);
    if (event.key === "ArrowLeft") show(now.at - 1);
  }
  function lift(event) {
    const moved = event.changedTouches[0].clientX - (touch.current ?? event.changedTouches[0].clientX);
    if (now.of > 1 && Math.abs(moved) > 50) show(now.at + (moved < 0 ? 1 : -1));
  }
  return (
    <div ref={box} className="b-wall" onClick={press}>
      {children}
      <dialog ref={dialog} aria-label="Picture" className="b-big-view" onClose={() => setNow(null)} onKeyDown={keys} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={lift}>
        {now && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- sizes come from our own media route */}
            <figure><img key={now.src} srcSet={now.sizes} sizes="100vw" src={now.src} alt={now.alt} style={now.style} />{(now.caption || now.about) && <figcaption>{now.caption && <strong>{now.caption}</strong>}{now.about && <span>{now.about}</span>}</figcaption>}</figure>
            <div className="b-big-tools">
              {now.of > 1 && <button type="button" aria-label="Picture before" onClick={() => show(now.at - 1)}>←</button>}
              {now.of > 1 && <span role="status">{now.at + 1} of {now.of}</span>}
              {now.of > 1 && <button type="button" aria-label="Next picture" onClick={() => show(now.at + 1)}>→</button>}
              <button type="button" onClick={() => dialog.current.close()}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
