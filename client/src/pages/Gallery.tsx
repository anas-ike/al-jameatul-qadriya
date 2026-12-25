import { ChevronLeft, ChevronRight, LayoutGrid, Rows3, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { choose, fallbackGalleryCategories, fallbackGalleryImages, languageMeta, t, type GalleryImage, type Language, type SiteData } from "@/lib/site";

function GalleryCarousel({ images, categoryKey, language, onOpen }: {
  images: GalleryImage[]; categoryKey: string; language: Language; onOpen: (image: GalleryImage) => void;
}) {
  const [index, setIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 600px)").matches);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelAt = useRef(0);
  const touchX = useRef<number | null>(null);
  const rtl = languageMeta[language].dir === "rtl";
  useEffect(() => { setIndex(0); }, [categoryKey]);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 600px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const safe = images.length ? Math.min(index, images.length - 1) : 0;
  const go = (delta: number) => { if (images.length < 2) return; setIndex(current => (Math.min(current, images.length - 1) + delta + images.length) % images.length); };
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || images.length < 2) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const now = Date.now();
      if (now - wheelAt.current < 300) return;
      wheelAt.current = now;
      const delta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
      go(delta > 0 ? 1 : -1);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [images.length]);
  const maxOff = isMobile ? 2 : 3;
  const spacing = isMobile ? 18 : 13;
  const widthFor = (abs: number) => (isMobile ? [34, 30, 26][abs] ?? 26 : [30, 24, 19, 15][abs] ?? 15);
  const offsetFor = (i: number) => {
    let off = i - safe;
    if (off > images.length / 2) off -= images.length;
    if (off < -images.length / 2) off += images.length;
    return off;
  };
  if (images.length === 0) {
    return <p className="quran-empty">{t(language, "No images in this category.", "اس زمرے میں کوئی تصویر نہیں ہے۔", "لا توجد صور في هذه الفئة.")}</p>;
  }
  return (
    <div>
      <div
        ref={stageRef} className="carousel-stage" role="region" aria-roledescription={t(language, "carousel", "کیروسل", "عارض")}
        aria-label={t(language, "Image carousel", "تصویری کیروسل", "عارض الصور")} tabIndex={0}
        onKeyDown={event => { if (event.key === "ArrowRight") go(rtl ? -1 : 1); if (event.key === "ArrowLeft") go(rtl ? 1 : -1); }}
        onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
        onTouchEnd={event => { if (touchX.current === null) return; const dx = event.changedTouches[0].clientX - touchX.current; touchX.current = null; if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1); }}
      >
        {images.map((image, i) => {
          const off = offsetFor(i);
          if (Math.abs(off) > maxOff) return null;
          const abs = Math.abs(off);
          return (
            <button type="button" key={image.id} className="carousel-card"
              style={{ left: `${50 + off * spacing}%`, width: `${widthFor(abs)}%`, transform: `translate(-50%, -50%) rotateY(${off * 9}deg)`, zIndex: maxOff - abs }}
              onClick={() => onOpen(image)}
              aria-label={`${t(language, "Open", "کھولیں", "افتح")} ${choose(image, "alt", language, image.altEn)}`}>
              <img src={image.url} alt={choose(image, "alt", language, image.altEn)} loading={off === 0 ? "eager" : "lazy"} draggable="false" />
            </button>
          );
        })}
      </div>
      <div className="carousel-bar">
        <span className="carousel-count">{safe + 1} / {images.length}</span>
        <span className="carousel-title">{choose(images[safe], "title", language, "Campus view")}</span>
        <span className="carousel-controls">
          <button type="button" className="icon-button" disabled={images.length < 2} onClick={() => go(-1)} aria-label={t(language, "Previous image", "پچھلی تصویر", "الصورة السابقة")}>{rtl ? <ChevronRight size={20} aria-hidden="true" /> : <ChevronLeft size={20} aria-hidden="true" />}</button>
          <button type="button" className="icon-button" disabled={images.length < 2} onClick={() => go(1)} aria-label={t(language, "Next image", "اگلی تصویر", "الصورة التالية")}>{rtl ? <ChevronLeft size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}</button>
        </span>
      </div>
      <p className="carousel-hint">{t(language, "Tap a photo to view it fullscreen. Roll the mouse wheel over the carousel to move through it.", "مکمل دیکھنے کے لیے تصویر پر ٹیپ کریں۔ آگے پیچھے جانے کے لیے کیروسل پر ماؤس وہیل گھمائیں۔", "اضغط على الصورة لعرضها كاملة. مرّر عجلة الفأرة فوق العارض للتنقّل بين الصور.")}</p>
    </div>
  );
}

export default function GalleryPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Gallery | AL-JAMEATUL QADRIYA");
  const [active, setActive] = useState("all");
  const [selected, setSelected] = useState<GalleryImage | null>(null);
  const [view, setView] = useState<"grid" | "carousel">("grid");
  const dialogTouchX = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rtl = languageMeta[language].dir === "rtl";
  const usingFallback = data.images.length === 0;
  const images = usingFallback ? fallbackGalleryImages : data.images;
  const categories = usingFallback ? fallbackGalleryCategories : data.categories;
  const filtered = active === "all" ? images : images.filter(image => image.categoryId === Number(active));
  useEffect(() => { const dialog = dialogRef.current; if (selected && dialog && !dialog.open) dialog.showModal(); if (!selected && dialog?.open) dialog.close(); }, [selected]);
  const selectedIndex = selected ? filtered.findIndex(image => image.id === selected.id) : -1;
  const goDialog = (delta: number) => { if (selectedIndex < 0 || filtered.length < 2) return; setSelected(filtered[(selectedIndex + delta + filtered.length) % filtered.length]); };

  return (
    <>
      <PageMasthead language={language} title={t(language, "Campus gallery", "کیمپس گیلری", "معرض الحرم")} />
      <section className="section" style={{ paddingBottom: 40 }}>
        <div className="page-frame">
          <div className="gallery-toolbar">
            <div className="gallery-filters" role="tablist" aria-label={t(language, "Gallery categories", "گیلری کی اقسام", "فئات المعرض")}>
              <button type="button" role="tab" className="filter-tab" aria-selected={active === "all"} aria-pressed={active === "all"} onClick={() => setActive("all")}>{t(language, "All", "تمام", "الكل")}</button>
              {categories.map(category => (
                <button type="button" key={category.id} role="tab" className="filter-tab" aria-selected={active === String(category.id)} aria-pressed={active === String(category.id)} onClick={() => setActive(String(category.id))}>
                  {choose(category, "name", language, category.nameEn)}
                </button>
              ))}
            </div>
            <div className="view-switch" role="group" aria-label={t(language, "Gallery view", "گیلری کا منظر", "عرض المعرض")}>
              <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid size={16} aria-hidden="true" />{t(language, "Grid", "گرڈ", "شبكة")}</button>
              <button type="button" aria-pressed={view === "carousel"} onClick={() => setView("carousel")}><Rows3 size={16} aria-hidden="true" />{t(language, "Carousel", "کیروسل", "عرض دوّار")}</button>
            </div>
          </div>
          {view === "grid" ? (
            <div className="gallery-grid">
              {filtered.map(image => (
                <button className="gallery-tile" type="button" key={image.id} onClick={() => setSelected(image)} aria-label={`${t(language, "Open", "کھولیں", "افتح")} ${choose(image, "alt", language, image.altEn)}`}>
                  <img src={image.url} alt={choose(image, "alt", language, image.altEn)} loading="lazy" />
                  <span className="tile-title">{choose(image, "title", language, "Campus view")}</span>
                </button>
              ))}
            </div>
          ) : (
            <GalleryCarousel images={filtered} categoryKey={active} language={language} onOpen={setSelected} />
          )}
        </div>
      </section>
      <dialog
        ref={dialogRef} className="gallery-dialog" onClose={() => setSelected(null)}
        onKeyDown={event => { if (event.key === "ArrowRight") goDialog(rtl ? -1 : 1); if (event.key === "ArrowLeft") goDialog(rtl ? 1 : -1); }}
        onTouchStart={event => { dialogTouchX.current = event.touches[0].clientX; }}
        onTouchEnd={event => { if (dialogTouchX.current === null) return; const dx = event.changedTouches[0].clientX - dialogTouchX.current; dialogTouchX.current = null; if (Math.abs(dx) > 48) goDialog(dx < 0 ? 1 : -1); }}
        aria-label={t(language, "Image preview", "تصویر کا پیش نظارہ", "معاينة الصورة")}
      >
        {selected && (
          <>
            <button type="button" className="dialog-close" onClick={() => setSelected(null)} aria-label={t(language, "Close image preview", "تصویر کا پیش نظارہ بند کریں", "إغلاق معاينة الصورة")}><X size={20} aria-hidden="true" /></button>
            <figure>
              <img src={selected.url} alt={choose(selected, "alt", language, selected.altEn)} />
              <figcaption>
                <strong>{choose(selected, "title", language, "Campus view")}</strong>
                <p>{choose(selected, "caption", language, choose(selected, "alt", language, selected.altEn))}</p>
              </figcaption>
            </figure>
            {selectedIndex >= 0 && (
              <div className="dialog-bar">
                <span className="dialog-count">{selectedIndex + 1} / {filtered.length}</span>
                {filtered.length > 1 && (
                  <span className="dialog-nav">
                    <button type="button" className="icon-button" onClick={() => goDialog(-1)} aria-label={t(language, "Previous image", "پچھلی تصویر", "الصورة السابقة")}>{rtl ? <ChevronRight size={20} aria-hidden="true" /> : <ChevronLeft size={20} aria-hidden="true" />}</button>
                    <button type="button" className="icon-button" onClick={() => goDialog(1)} aria-label={t(language, "Next image", "اگلی تصویر", "الصورة التالية")}>{rtl ? <ChevronLeft size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}</button>
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
