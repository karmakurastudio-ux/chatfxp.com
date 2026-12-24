import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  ExternalLink,
  Image as ImageIcon,
  Minus,
  Pencil,
  RotateCcw,
  Send,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { useChatContext, type OpenDmWindow } from '../contexts/ChatContext';
import { UserAvatar } from './PortalLogo';

const QUICK_EMOJIS = ['😊', '😂', '❤️', '🔥', '👏', '🎉', '🙏', '✨', '😎', '🤩', '👍', '💬'] as const;

function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  return match ? match[0] : null;
}

function formatMsgTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false }).format(
      new Date(ts),
    );
  } catch {
    return '';
  }
}

interface FloatingDmDockProps {
  onOpenProfile?: (uid: string) => void;
  chromeHidden?: boolean;
}

function DmWindowCard({
  dm,
  onOpenProfile,
  mobileFullscreen = false,
}: {
  dm: OpenDmWindow;
  onOpenProfile?: (uid: string) => void;
  mobileFullscreen?: boolean;
}) {
  const { closeDm, toggleMinimizeDm, sendDmMessage, editDmMessage, deleteDmMessage, retryDmMessage, markDmRead } =
    useChatContext();
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [imagePromptOpen, setImagePromptOpen] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!dm.minimized) {
      markDmRead(dm.uid);
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [dm.messages.length, dm.typing, dm.minimized, dm.uid, markDmRead]);

  const handleSend = () => {
    const cleanText = draft.trim();
    const cleanImg = imageUrlDraft.trim();
    if (!cleanText && !cleanImg) return;
    sendDmMessage(dm.uid, cleanText, cleanImg || undefined);
    setDraft('');
    setImageUrlDraft('');
    setImagePromptOpen(false);
    setEmojiOpen(false);
  };

  if (dm.minimized && !mobileFullscreen) {
    return (
      <button
        type="button"
        onClick={() => toggleMinimizeDm(dm.uid)}
        className="milk-glass-drawer h-11 px-3 rounded-t-2xl border border-b-0 border-white/60 dark:border-emerald-200/15 shadow-xl flex items-center gap-2 text-right min-w-[168px] max-w-[210px] hover:brightness-105 transition-all"
      >
        <div className="relative shrink-0">
          <UserAvatar src={dm.avatarUrl} name={dm.name} size="xs" />
          <span
            className={`absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#0a1d17] ${
              dm.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
        </div>
        <span className="text-xs font-bold text-slate-900 dark:text-white truncate flex-1">{dm.name}</span>
        {dm.unread > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {dm.unread}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      dir="rtl"
      className={`milk-glass-drawer flex flex-col border border-white/65 dark:border-emerald-200/20 shadow-2xl overflow-hidden ${
        mobileFullscreen ? 'w-full h-full rounded-none' : 'w-[288px] h-[360px] rounded-t-2xl border-b-0'
      }`}
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-emerald-950/10 dark:border-emerald-200/15 flex items-center justify-between gap-2 shrink-0 bg-white/55 dark:bg-[#0b1f18]/75">
        <button
          type="button"
          onClick={() => onOpenProfile?.(dm.uid)}
          className="flex items-center gap-2 min-w-0 text-right hover:opacity-85 transition-opacity"
        >
          <div className="relative shrink-0">
            <UserAvatar src={dm.avatarUrl} name={dm.name} size="xs" />
            <span
              className={`absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#0b1f18] ${
                dm.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-950 dark:text-white truncate">{dm.name}</div>
            <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
              {dm.typing ? 'מקליד/ה...' : dm.isOnline ? 'מחובר/ת עכשיו' : dm.city || 'לא מחובר/ת'}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          {!mobileFullscreen && (
            <button
              type="button"
              onClick={() => toggleMinimizeDm(dm.uid)}
              aria-label="מזער שיחה"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => closeDm(dm.uid)}
            aria-label="סגור שיחה"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-2">
        {dm.messages.map((msg) => {
          const isMe = msg.sender === 'me';
          const isEditing = editingMsgId === msg.id;
          const isConfirmDelete = confirmDeleteId === msg.id;
          const url = extractFirstUrl(msg.text);
          return (
            <div key={msg.id} className={`group flex flex-col ${isMe ? 'items-start' : 'items-end'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed shadow-xs ${
                  msg.failed
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100 border border-rose-300 dark:border-rose-700 rounded-tr-sm'
                    : isMe
                      ? 'bg-[#0f5e43] text-white rounded-tr-sm'
                      : 'bg-white/85 dark:bg-[#132c24] text-slate-900 dark:text-slate-100 border border-black/5 dark:border-white/10 rounded-tl-sm'
                }`}
              >
                {msg.imageUrl && (
                  <img
                    src={msg.imageUrl}
                    alt="תמונה בשיחה"
                    className="w-full max-h-36 object-cover rounded-xl mb-1.5"
                    loading="lazy"
                  />
                )}
                {isEditing ? (
                  <div className="space-y-1.5 min-w-[170px]">
                    <input
                      type="text"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (editDraft.trim()) {
                            editDmMessage(dm.uid, msg.id, editDraft);
                            setEditingMsgId(null);
                          }
                        } else if (e.key === 'Escape') {
                          setEditingMsgId(null);
                        }
                      }}
                      autoFocus
                      className="w-full h-7 px-2 rounded-lg bg-white text-slate-900 border border-emerald-200 text-xs focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-1 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="px-2 py-0.5 rounded bg-black/15 hover:bg-black/25 text-white"
                      >
                        ביטול
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editDraft.trim()) {
                            editDmMessage(dm.uid, msg.id, editDraft);
                            setEditingMsgId(null);
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 hover:bg-amber-300"
                      >
                        שמור
                      </button>
                    </div>
                  </div>
                ) : (
                  msg.text && <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                )}
                {!isEditing && url && /^https?:\/\//i.test(url) && (
                  <a
                    href={url}
                    target="_blank"
                    rel="ugc nofollow noopener noreferrer"
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] underline break-all ${
                      msg.failed
                        ? 'text-rose-700 dark:text-rose-300'
                        : isMe
                          ? 'text-emerald-100'
                          : 'text-[#0f5e43] dark:text-emerald-300'
                    }`}
                  >
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    <span>פתח קישור</span>
                  </a>
                )}
              </div>

              {msg.failed && (
                <div className="mt-1 px-1 flex items-center gap-1.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{msg.errorMessage || 'שליחה נכשלה'}</span>
                  <button
                    type="button"
                    onClick={() => retryDmMessage(dm.uid, msg.id)}
                    className="inline-flex items-center gap-0.5 underline hover:text-rose-800 dark:hover:text-rose-200"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>נסה שוב</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDmMessage(dm.uid, msg.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="הסר הודעה שנכשלה"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5 mt-0.5 px-1 text-[9px] text-slate-500 dark:text-slate-400">
                <span>{formatMsgTime(msg.createdAt)}</span>
                {msg.edited && <span>(נערך)</span>}
                {isMe && !msg.failed && (
                  msg.pending ? (
                    <span className="text-[9px]">שולח...</span>
                  ) : msg.read ? (
                    <CheckCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )
                )}
                {isMe && !isEditing && !msg.failed && (
                  <span className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity mr-1">
                    {isConfirmDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            deleteDmMessage(dm.uid, msg.id);
                            setConfirmDeleteId(null);
                          }}
                          className="text-rose-600 font-bold hover:underline"
                        >
                          מחק
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-slate-500 hover:underline"
                        >
                          ביטול
                        </button>
                      </>
                    ) : (
                      <>
                        {msg.text && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditDraft(msg.text);
                              setConfirmDeleteId(null);
                            }}
                            aria-label="ערוך הודעה"
                            title="ערוך"
                            className="hover:text-[#0f5e43] dark:hover:text-emerald-400"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(msg.id)}
                          aria-label="מחק הודעה"
                          title="מחק"
                          className="hover:text-rose-600"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {dm.typing && (
          <div className="flex justify-end">
            <div className="px-3 py-1.5 rounded-2xl bg-white/80 dark:bg-[#132c24] text-[11px] text-slate-600 dark:text-slate-300 border border-black/5 dark:border-white/10">
              מקליד/ה...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Emoji / Image URL pop-bar */}
      {emojiOpen && (
        <div className="px-2.5 py-1.5 border-t border-emerald-950/10 dark:border-emerald-200/15 flex items-center gap-1 flex-wrap bg-white/75 dark:bg-[#0d221c]">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setDraft((prev) => `${prev}${em}`)}
              className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-base flex items-center justify-center"
            >
              {em}
            </button>
          ))}
        </div>
      )}
      {imagePromptOpen && (
        <div className="px-2.5 py-1.5 border-t border-emerald-950/10 dark:border-emerald-200/15 bg-white/75 dark:bg-[#0d221c]">
          <input
            type="url"
            dir="ltr"
            value={imageUrlDraft}
            onChange={(e) => setImageUrlDraft(e.target.value)}
            placeholder="https://... קישור לתמונה"
            className="w-full h-7 px-2 rounded-lg bg-white dark:bg-[#143027] border border-emerald-950/15 dark:border-white/15 text-[11px]"
          />
        </div>
      )}

      {/* Composer */}
      <div className="p-2 border-t border-emerald-950/10 dark:border-emerald-200/15 flex items-center gap-1 shrink-0 bg-white/60 dark:bg-[#0b1f18]/80">
        <button
          type="button"
          onClick={() => {
            setEmojiOpen((v) => !v);
            setImagePromptOpen(false);
          }}
          aria-label="אימוג׳י"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
        >
          <Smile className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setImagePromptOpen((v) => !v);
            setEmojiOpen(false);
          }}
          aria-label="צרף תמונה"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
        >
          <ImageIcon className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="כתוב הודעה..."
          className="flex-1 min-w-0 h-8 px-2.5 rounded-xl bg-white/85 dark:bg-[#132c24] border border-emerald-950/12 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
        />
        <button
          type="button"
          onClick={handleSend}
          aria-label="שלח הודעה"
          className="w-8 h-8 rounded-xl bg-[#0f5e43] hover:bg-[#0b4732] text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function FloatingDmDock({ onOpenProfile, chromeHidden = false }: FloatingDmDockProps) {
  const { openDms, mobileDockOpen, setMobileDockOpen } = useChatContext();

  if (openDms.length === 0) return null;

  const activeMobileDm = openDms[openDms.length - 1];

  return (
    <>
      {/* Desktop: up to 3 anchored floating windows along bottom-right edge */}
      <div
        className={`hidden md:flex fixed ${
          chromeHidden ? 'bottom-0' : 'bottom-[46px]'
        } right-4 z-35 items-end gap-2.5 pointer-events-none`}
      >
        {openDms.map((dm) => (
          <div key={dm.uid} className="pointer-events-auto">
            <DmWindowCard dm={dm} onOpenProfile={onOpenProfile} />
          </div>
        ))}
      </div>

      {/* Mobile: full-screen drawer when opened */}
      {mobileDockOpen && activeMobileDm && (
        <div className="md:hidden fixed inset-0 z-[95] bg-slate-950/40 backdrop-blur-xs flex flex-col">
          <div className="flex-1 min-h-0">
            <DmWindowCard dm={activeMobileDm} onOpenProfile={onOpenProfile} mobileFullscreen />
          </div>
          {openDms.length > 1 && (
            <div className="px-3 py-2 bg-white/95 dark:bg-[#091814] border-t border-black/10 flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setMobileDockOpen(false)}
                className="text-xs font-bold px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                סגור
              </button>
              {openDms.map((d) => (
                <span key={d.uid} className="text-[11px] font-semibold truncate">
                  {d.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
