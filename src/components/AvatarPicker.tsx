import { useRef, useState } from 'react';
import { Check, Upload } from 'lucide-react';
import {
  BUILTIN_ILLUSTRATED_AVATARS,
  compressAvatarImageFile,
} from '../data/illustratedAvatars';
import { UserAvatar } from './PortalLogo';

interface AvatarPickerProps {
  value: string;
  userName: string;
  googlePhotoUrl?: string | null;
  onChange: (nextAvatarUrl: string) => void;
  compact?: boolean;
}

export function AvatarPicker({
  value,
  userName,
  googlePhotoUrl,
  onChange,
  compact = false,
}: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const compressed = await compressAvatarImageFile(file, 160);
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בהעלאת התמונה.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2.5" dir="rtl">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar src={value} name={userName || 'חבר'} size={compact ? 'sm' : 'md'} />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              בחר אווטאר מאויר או העלה תמונה אישית
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              מתעדכן מיד בסרגל העליון, בפוסטים, בתגובות ובצ׳אט
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {googlePhotoUrl && (
            <button
              type="button"
              onClick={() => onChange(googlePhotoUrl)}
              className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                value === googlePhotoUrl
                  ? 'border-[#0f5e43] bg-emerald-50 dark:bg-emerald-950/40 text-[#0f5e43] dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0f5e43]'
              }`}
            >
              <img
                src={googlePhotoUrl}
                alt="Google"
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover"
              />
              <span>Google</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-3 rounded-xl bg-[#0f5e43] hover:bg-[#0b4934] disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>{uploading ? 'מעבד...' : 'העלה תמונה'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      <div
        className={`grid ${
          compact ? 'grid-cols-4 sm:grid-cols-8 gap-1.5' : 'grid-cols-4 sm:grid-cols-8 gap-2'
        }`}
      >
        {BUILTIN_ILLUSTRATED_AVATARS.map((av) => {
          const isSelected = value === av.url;
          return (
            <button
              key={av.id}
              type="button"
              onClick={() => onChange(av.url)}
              title={av.labelHe}
              aria-label={av.labelHe}
              aria-pressed={isSelected}
              className={`relative p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                isSelected
                  ? 'border-[#0f5e43] bg-emerald-50/80 dark:bg-emerald-950/45 ring-2 ring-[#0f5e43]/25'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-[#0f5e43]/50 hover:bg-slate-50 dark:hover:bg-slate-900/60'
              }`}
            >
              <UserAvatar src={av.url} name={av.labelHe} size={compact ? 'sm' : 'md'} />
              {!compact && (
                <span className="text-[9.5px] font-medium text-slate-600 dark:text-slate-300 truncate max-w-full">
                  {av.labelHe}
                </span>
              )}
              {isSelected && (
                <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-[#0f5e43] text-white flex items-center justify-center shadow-xs">
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
