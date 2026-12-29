import { useRef } from "react";

export default function SnippetRow({ title, count, children }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 640, behavior: "smooth" });

  return (
    <section className="srow">
      <h2>
        {title} <span className="srow-count">{count}</span>
      </h2>
      <div className="srow-wrap">
        <button className="arrow arrow-left" onClick={() => scroll(-1)} aria-label="Scroll left">‹</button>
        <div className="srow-scroll" ref={ref}>{children}</div>
        <button className="arrow arrow-right" onClick={() => scroll(1)} aria-label="Scroll right">›</button>
      </div>
    </section>
  );
}