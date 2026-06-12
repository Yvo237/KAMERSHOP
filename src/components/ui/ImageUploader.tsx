import { useRef, useState, useCallback, type DragEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Upload, X, Image as ImageIcon, Star, AlertCircle, Loader2, GripVertical,
} from "lucide-react";
import { compressImage } from "../../utils/imageUtils";

interface Props {
  value: string[];                       // tableau de data URLs
  onChange: (images: string[]) => void;
  maxImages?: number;
  maxSizeMB?: number;
}

export default function ImageUploader({
  value, onChange, maxImages = 5, maxSizeMB = 5,
}: Props) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      setError(null);
      const arr = Array.from(files);
      if (arr.length === 0) return;

      const remaining = maxImages - value.length;
      if (remaining <= 0) {
        setError(t("uploader.maxReached", { n: maxImages }));
        return;
      }
      const toProcess = arr.slice(0, remaining);

      setLoading(true);
      try {
        const results: string[] = [];
        for (const file of toProcess) {
          if (!file.type.startsWith("image/")) {
            setError(t("uploader.invalidType"));
            continue;
          }
          if (file.size > maxSizeMB * 1024 * 1024) {
            setError(t("uploader.tooLarge", { size: maxSizeMB }));
            continue;
          }
          const dataUrl = await compressImage(file);
          results.push(dataUrl);
        }
        if (results.length > 0) {
          onChange([...value, ...results]);
        }
      } catch (e: any) {
        setError(e?.message || "Upload error");
      } finally {
        setLoading(false);
      }
    },
    [value, onChange, maxImages, maxSizeMB, t]
  );

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  };

  const removeAt = (i: number) => {
    const copy = [...value];
    copy.splice(i, 1);
    onChange(copy);
  };

  const makeMain = (i: number) => {
    if (i === 0) return;
    const copy = [...value];
    const [item] = copy.splice(i, 1);
    copy.unshift(item);
    onChange(copy);
  };

  // Reorder via drag des miniatures
  const onThumbDragStart = (i: number) => () => setDragIndex(i);
  const onThumbDragOver = (i: number) => (e: DragEvent) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === i) return;
    const copy = [...value];
    const [item] = copy.splice(dragIndex, 1);
    copy.splice(i, 0, item);
    onChange(copy);
    setDragIndex(i);
  };
  const onThumbDragEnd = () => setDragIndex(null);

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={
          "relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition " +
          (dragOver
            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
            : "border-slate-300 dark:border-slate-700 hover:border-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800/40")
        }
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        {loading ? (
          <div className="flex flex-col items-center gap-2 text-emerald-600">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p className="text-sm font-semibold">{t("uploader.processing")}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
            <Upload className="w-8 h-8" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t("uploader.dropHere")}
            </p>
            <p className="text-xs">
              {t("uploader.hint", { max: maxImages, size: maxSizeMB })}
            </p>
            <p className="text-[11px] text-slate-400">
              {value.length}/{maxImages}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-2.5 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Previews */}
      {value.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {value.map((img, i) => (
            <div
              key={i}
              draggable
              onDragStart={onThumbDragStart(i)}
              onDragOver={onThumbDragOver(i)}
              onDragEnd={onThumbDragEnd}
              className={
                "relative aspect-square rounded-lg overflow-hidden border-2 group cursor-move " +
                (i === 0
                  ? "border-emerald-500 ring-2 ring-emerald-500/30"
                  : "border-slate-200 dark:border-slate-700")
              }
            >
              <img src={img} alt="" className="w-full h-full object-cover" />

              {i === 0 && (
                <span className="absolute top-1 left-1 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5 fill-white" />
                  {t("uploader.main")}
                </span>
              )}

              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); makeMain(i); }}
                    title={t("uploader.setMain")}
                    className="p-1.5 bg-white/90 hover:bg-white rounded-full text-emerald-700"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeAt(i); }}
                  title={t("uploader.remove")}
                  className="p-1.5 bg-white/90 hover:bg-white rounded-full text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <GripVertical className="absolute bottom-0.5 right-0.5 w-3 h-3 text-white/70 drop-shadow" />
            </div>
          ))}

          {value.length < maxImages && !loading && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="aspect-square rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-400 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-emerald-600"
            >
              <ImageIcon className="w-5 h-5" />
              <span className="text-[10px] font-bold">+ {t("uploader.add")}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
