import { useCallback, useEffect, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Check,
  Crop,
  Image as ImageIcon,
  Maximize2,
  Move,
  RotateCcw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PRELOADED_BANNERS } from '../utils/profileBranding';

interface BannerUploadCropperProps {
  currentBannerUrl: string;
  currentFitMode?: 'cover' | 'fit';
  onApplyBanner: (bannerUrl: string, fitMode: 'cover' | 'fit') => void;
  onResetDefault?: () => void;
  compact?: boolean;
}

const OUT_W = 1200;
const OUT_H = 400; // Exact 3:1 responsive profile hero ratio

/**
 * Easy Banner Upload & Auto-Resizer / Interactive Cropper.
 * - Upload any image (JPG/PNG/WebP) from device
 * - Auto-Resize to 1200x400 with choice of:
 *   1) "חיתוך ומילוי (Crop / Cover)" with zoom + drag-to-reposition
 *   2) "התאמה מלאה (Auto-Fit)" showing 100% of image with blurred ambient backdrop
 * - Instant 1-click Preloaded Banner Gallery
 */
export function BannerUploadCropper({
  currentBannerUrl,
  currentFitMode = 'cover',
  onApplyBanner,
  onResetDefault,
  compact = false,
}: BannerUploadCropperProps) {
  const [sourceDataUrl, setSourceDataUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<'cover' | 'fit'>(currentFitMode);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0); // -100 to 100
  const [offsetY, setOffsetY] = useState<number>(0); // -100 to 100
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [appliedFlash, setAppliedFlash] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const renderToCanvas = useCallback(
    (canvas: HTMLCanvasElement, img: HTMLImageElement, targetW: number, targetH: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = targetW;
      canvas.height = targetH;

      // Dark emerald-tinted neutral backdrop
      ctx.fillStyle = '#071310';
      ctx.fillRect(0, 0, targetW, targetH);

      const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const boxRatio = targetW / targetH;

      if (mode === 'fit') {
        // Soft blurred cover backdrop so auto-fit never looks like harsh black bars
        ctx.save();
        ctx.filter = 'blur(22px) brightness(0.55)';
        let bgW = targetW;
        let bgH = targetH;
        if (imgRatio > boxRatio) {
          bgH = targetH * 1.15;
          bgW = bgH * imgRatio;
        } else {
          bgW = targetW * 1.15;
          bgH = bgW / imgRatio;
        }
        ctx.drawImage(img, (targetW - bgW) / 2, (targetH - bgH) / 2, bgW, bgH);
        ctx.restore();

        // Crisp contained foreground image scaled cleanly to fit 100%
        let drawW = targetW;
        let drawH = targetH;
        if (imgRatio > boxRatio) {
          drawW = targetW * zoom;
          drawH = drawW / imgRatio;
        } else {
          drawH = targetH * zoom;
          drawW = drawH * imgRatio;
        }
        const dx = (targetW - drawW) / 2 + (offsetX / 100) * (targetW * 0.25);
        const dy = (targetH - drawH) / 2 + (offsetY / 100) * (targetH * 0.25);
        ctx.drawImage(img, dx, dy, drawW, drawH);
      } else {
        // Interactive Cover / Crop
        let baseW = targetW;
        let baseH = targetH;
        if (imgRatio > boxRatio) {
          baseH = targetH;
          baseW = baseH * imgRatio;
        } else {
          baseW = targetW;
          baseH = baseW / imgRatio;
        }
        const drawW = baseW * zoom;
        const drawH = baseH * zoom;
        const maxPanX = Math.max(0, (drawW - targetW) / 2);
        const maxPanY = Math.max(0, (drawH - targetH) / 2);
        const dx = (targetW - drawW) / 2 + (offsetX / 100) * maxPanX;
        const dy = (targetH - drawH) / 2 + (offsetY / 100) * maxPanY;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }
    },
    [mode, zoom, offsetX, offsetY],
  );

  // Load uploaded image into HTMLImageElement for instant canvas preview
  useEffect(() => {
    if (!sourceDataUrl) {
      loadedImageRef.current = null;
      setNaturalSize(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      if (previewCanvasRef.current) {
        renderToCanvas(previewCanvasRef.current, img, 900, 300);
      }
    };
    img.onerror = () => {
      setErrorMsg('לא ניתן לקרוא את קובץ התמונה. נסה קובץ JPG, PNG או WebP.');
    };
    img.src = sourceDataUrl;
  }, [sourceDataUrl, renderToCanvas]);

  // Re-render preview on zoom/pan/mode change
  useEffect(() => {
    if (loadedImageRef.current && previewCanvasRef.current) {
      renderToCanvas(previewCanvasRef.current, loadedImageRef.current, 900, 300);
    }
  }, [mode, zoom, offsetX, offsetY, renderToCanvas]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('נא לבחור קובץ תמונה בלבד (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('הקובץ גדול מדי (מקסימום 12MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceDataUrl(reader.result);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffsetX(Math.max(-100, Math.min(100, Math.round(dragRef.current.origX + dx * 0.45))));
    setOffsetY(Math.max(-100, Math.min(100, Math.round(dragRef.current.origY + dy * 0.65))));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleExportCropped = () => {
    const img = loadedImageRef.current;
    if (!img) return;
    const offscreen = document.createElement('canvas');
    renderToCanvas(offscreen, img, OUT_W, OUT_H);
    // Export compressed WebP (fallback JPEG) so localStorage & preview stay blazing fast
    let exported = '';
    try {
      exported = offscreen.toDataURL('image/webp', 0.82);
      if (!exported.startsWith('data:image/webp')) {
        exported = offscreen.toDataURL('image/jpeg', 0.82);
      }
    } catch {
      exported = offscreen.toDataURL('image/jpeg', 0.8);
    }
    onApplyBanner(exported, mode);
    setSourceDataUrl('');
    setAppliedFlash(true);
    window.setTimeout(() => setAppliedFlash(false), 2000);
  };

  return (
    <div dir="rtl" className="space-y-4">
      {/* Upload Dropzone + Auto-Resize Explanation */}
      <div className="rounded-2xl border border-dashed border-[#0f5e43]/45 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-[#0b1f19]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
            <span>העלאת באנר אישי עם התאמה וחיתוך אוטומטי (1200×400)</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            העלה כל תמונה מהמכשיר — המערכת תבצע Auto-Resize אוטומטי ותאפשר לך לבחור Fit מלא או חיתוך וזום מדויק.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>בחר תמונה להעלאה</span>
          </button>
          {currentBannerUrl && onResetDefault && (
            <button
              type="button"
              onClick={onResetDefault}
              title="אפס לבאנר ברירת המחדל"
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-rose-400 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>איפוס</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {appliedFlash && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" />
          <span>הבאנר הותאם, נחתך ונשמר בהצלחה!</span>
        </div>
      )}

      {/* Interactive Crop / Auto-Fit Studio (Visible immediately after selecting a file) */}
      {sourceDataUrl && (
        <div className="rounded-2xl bg-slate-950/95 border border-emerald-500/40 p-4 space-y-3 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5" />
              <span>גרור את התמונה בתוך המסגרת או כוון זום והתאמה</span>
              {naturalSize && (
                <span className="text-[10px] font-mono text-slate-400">
                  ({naturalSize.w}×{naturalSize.h} → 1200×400)
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('cover');
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  mode === 'cover' ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Crop className="w-3 h-3" />
                <span>חיתוך מלא (Crop)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('fit');
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  mode === 'fit' ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Maximize2 className="w-3 h-3" />
                <span>התאמה מלאה (Fit)</span>
              </button>
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-white/20 bg-black aspect-[3/1] w-full">
            <canvas
              ref={previewCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ touchAction: 'none' }}
              className="w-full h-full object-cover cursor-grab active:cursor-grabbing"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
            <label className="space-y-1">
              <div className="flex items-center justify-between text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <ZoomIn className="w-3 h-3" />
                  זום ({Math.round(zoom * 100)}%)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  className="text-emerald-300 hover:underline"
                >
                  אפס
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-slate-300">
                <span>מיקום אופקי</span>
                <span className="font-mono">{offsetX}%</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-slate-300">
                <span>מיקום אנכי</span>
                <span className="font-mono">{offsetY}%</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSourceDataUrl('')}
              className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center gap-1"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              <span>ביטול</span>
            </button>
            <button
              type="button"
              onClick={handleExportCropped}
              className="h-9 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>שמור והחל באנר מותאם</span>
            </button>
          </div>
        </div>
      )}

      {/* Preloaded High-Res Community Banner Gallery */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#c79236]" />
          <span>או בחר באנר מוכן בלחיצה אחת</span>
        </div>
        <div className={`grid ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'} gap-2`}>
          {PRELOADED_BANNERS.map((banner) => {
            const active = currentBannerUrl === banner.url;
            return (
              <button
                key={banner.id}
                type="button"
                onClick={() => onApplyBanner(banner.url, 'cover')}
                className={`group relative rounded-xl overflow-hidden border text-right transition-all ${
                  active
                    ? 'border-[#0f5e43] dark:border-emerald-400 ring-2 ring-[#0f5e43]/30'
                    : 'border-slate-200 dark:border-slate-700 hover:border-[#c79236]'
                }`}
              >
                <div className="aspect-[3/1] w-full bg-slate-900 overflow-hidden">
                  <img
                    src={banner.url}
                    alt={banner.labelHe}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="px-2 py-1 bg-white dark:bg-[#0d1e19] text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate flex items-center justify-between gap-1">
                  <span className="truncate">{banner.labelHe}</span>
                  {active && <Check className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
