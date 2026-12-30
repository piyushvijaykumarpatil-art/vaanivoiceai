import React, { useRef, useState } from 'react';
import {
  Paperclip,
  FileText,
  Image as ImageIcon,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Trash2,
} from 'lucide-react';
import type { StudyMaterial } from '../types';
import type { AttachedImageData } from '../services/apiService';
import {
  analyzeAndSaveStudyFile,
  compressImageToJpegBase64,
  deleteStudyMaterial,
  validateStudyFile,
} from '../services/studyService';

interface UploadPreview {
  filename: string;
  fileType: 'pdf' | 'image' | 'txt';
  status: 'uploading' | 'done' | 'error';
  message: string;
}

interface StudyUploaderProps {
  activeMaterial: StudyMaterial | null;
  savedMaterials: StudyMaterial[];
  onMaterialSelected: (material: StudyMaterial | null) => void;
  onMaterialsChange: (materials: StudyMaterial[]) => void;
  onImageAttached?: (image: AttachedImageData | null) => void;
  onInstantImageSolve?: (image: AttachedImageData) => void;
}

/**
 * Paperclip / upload button beside the mic button supporting PDFs & images
 * (PNG, JPG, WEBP, max 10 MB).
 * - Images: compressed client-side (max 1024px, JPEG 0.72) and streamed to Vaani
 *   INSTANTLY with zero blocking extraction round-trip.
 * - PDFs: client-side selectable text extraction via pdfjs-dist + Supabase cache.
 */
export const StudyUploader: React.FC<StudyUploaderProps> = ({
  activeMaterial,
  savedMaterials,
  onMaterialSelected,
  onMaterialsChange,
  onImageAttached,
  onInstantImageSolve,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<UploadPreview | null>(null);
  const [showSaved, setShowSaved] = useState(false);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validation = validateStudyFile(file);
    if (!validation.valid || !validation.type) {
      setPreview({
        filename: file.name,
        fileType: 'pdf',
        status: 'error',
        message: validation.error || 'Invalid file.',
      });
      return;
    }

    // FAST PATH FOR IMAGES: compress in <50ms and stream answer immediately (1 round-trip!)
    if (validation.type === 'image' && onInstantImageSolve) {
      setPreview({
        filename: file.name,
        fileType: 'image',
        status: 'uploading',
        message: 'Compressing...',
      });
      try {
        const compressed = await compressImageToJpegBase64(file, 1024, 0.72);
        const imagePayload: AttachedImageData = {
          mimeType: compressed.mimeType,
          data: compressed.base64,
          filename: file.name,
        };
        setPreview({
          filename: file.name,
          fileType: 'image',
          status: 'done',
          message: `Sent (${compressed.approxKB} KB)`,
        });
        window.setTimeout(() => setPreview(null), 900);
        onInstantImageSolve(imagePayload);
        return;
      } catch (err: unknown) {
        setPreview({
          filename: file.name,
          fileType: 'image',
          status: 'error',
          message: err instanceof Error ? err.message : 'Image compression failed.',
        });
        return;
      }
    }

    setPreview({
      filename: file.name,
      fileType: validation.type,
      status: 'uploading',
      message: 'Preparing...',
    });

    try {
      const { material: saved, fromCache, compressedImage } = await analyzeAndSaveStudyFile(
        file,
        (statusMsg) => {
          setPreview((prev) =>
            prev ? { ...prev, status: 'uploading', message: statusMsg } : prev
          );
        }
      );

      // Forward compressed image inlineData to the chat input dock so "solve this paper" works directly
      if (compressedImage) {
        onImageAttached?.(compressedImage);
      } else {
        onImageAttached?.(null);
      }

      setPreview({
        filename: file.name,
        fileType: validation.type,
        status: 'done',
        message: fromCache
          ? `Cached • ${saved.extractedQuestions.length} Qs`
          : `${saved.extractedQuestions.length} Qs • Saved`,
      });
      onMaterialsChange([saved, ...savedMaterials.filter((m) => m.id !== saved.id)]);
      onMaterialSelected(saved);
      window.setTimeout(() => setPreview(null), 1100);
    } catch (err: unknown) {
      setPreview({
        filename: file.name,
        fileType: validation.type,
        status: 'error',
        message: err instanceof Error ? err.message : 'Upload failed.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (activeMaterial?.id === id) {
      onMaterialSelected(null);
    }
    onMaterialsChange(savedMaterials.filter((m) => m.id !== id));
    await deleteStudyMaterial(id);
  };

  return (
    <div className="relative flex items-center gap-1 flex-shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf,.txt,.md,text/plain,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Removable Upload Preview Chip */}
      {preview && (
        <div
          className={`absolute bottom-12 left-0 z-30 flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[11px] shadow-xl backdrop-blur-2xl max-w-[290px] ${
            preview.status === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : preview.status === 'done'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-[#0B0F17]/95 border-amber-500/40 text-amber-100'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
              preview.fileType === 'pdf'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
            }`}
          >
            {preview.fileType === 'pdf' ? (
              <FileText className="w-2.5 h-2.5" />
            ) : (
              <ImageIcon className="w-2.5 h-2.5" />
            )}
            {preview.fileType}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{preview.filename}</p>
            <p className="truncate opacity-80 flex items-center gap-1">
              {preview.status === 'uploading' && (
                <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
              )}
              {preview.status === 'done' && (
                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
              )}
              {preview.status === 'error' && (
                <AlertCircle className="w-2.5 h-2.5 shrink-0" />
              )}
              <span className="truncate">{preview.message}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPreview(null);
              if (preview.fileType === 'image') onImageAttached?.(null);
            }}
            aria-label="Remove upload preview"
            className="p-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Saved Study Notes Popover */}
      {showSaved && (
        <div className="absolute bottom-12 left-0 z-30 w-72 rounded-2xl border border-amber-500/30 bg-[#0B0F17]/95 p-3 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Saved Notes ({savedMaterials.length})
            </span>
            <button
              type="button"
              onClick={() => setShowSaved(false)}
              className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close saved notes"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {savedMaterials.length === 0 ? (
            <p className="text-[11px] text-slate-400 py-3 text-center">
              No saved notes yet. Upload a PDF, `.txt`, or exam paper image.
            </p>
          ) : (
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
              {savedMaterials.map((mat) => {
                const isActive = activeMaterial?.id === mat.id;
                return (
                  <div
                    key={mat.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-all ${
                      isActive
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-200 hover:border-amber-500/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onMaterialSelected(mat);
                        setShowSaved(false);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs font-semibold truncate">{mat.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {mat.topicTags[0] || mat.topic} • {mat.extractedQuestions.length} Qs
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(mat.id)}
                      aria-label={`Delete ${mat.title}`}
                      className="p-1 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Paperclip Upload Button */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={preview?.status === 'uploading'}
        title="Upload PDF, PNG, JPG, or WEBP study material (max 10 MB)"
        aria-label="Upload study material"
        className="h-9 w-9 rounded-xl border border-amber-500/25 bg-slate-900/90 hover:bg-slate-800 hover:border-amber-400/50 text-amber-200 flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer"
      >
        {preview?.status === 'uploading' ? (
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        ) : (
          <Paperclip className="w-4 h-4" />
        )}
      </button>

      {/* Saved Notes Quick Reopen */}
      {savedMaterials.length > 0 && (
        <button
          type="button"
          onClick={() => setShowSaved((prev) => !prev)}
          title="Reopen saved study notes"
          aria-label="Reopen saved study notes"
          className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
            showSaved || activeMaterial
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-700/80 bg-slate-900/90 text-slate-400 hover:text-amber-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
