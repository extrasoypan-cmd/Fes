import { useEffect, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import {
  buildCopyText,
  buildSharePayload,
  COMMUNITY_LINE,
  CREATOR_CREDIT,
  FULL_MESSAGE,
} from '../utils/share';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShareModal({ isOpen, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const currentUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : '';
  const payload = buildSharePayload(currentUrl);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    setStatusMessage(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      const text = buildCopyText(payload);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement('textarea');
        temp.value = text;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      setStatusMessage('Enlace y mensaje copiados para compartir en la comunidad.');
    } catch {
      setStatusMessage('No se pudo copiar automáticamente. Copia el enlace desde el cuadro.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share(payload);
      setStatusMessage('Compartido con éxito.');
    } catch {
      // User cancelled native share sheet; do nothing intrusive.
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b152a] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-dialog-title"
              className="font-display text-xl font-bold tracking-[0.08em] text-[#fdf8ec]"
            >
              Compartir F.E.S — Navidad
            </h2>
            <p className="mt-1 text-xs text-[#b8c7e0]">
              Envía esta felicitación navideña a toda la comunidad.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de compartir"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#c9d7ee] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Share Card Preview featuring the official F.E.S Navidad artwork */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#f5c056]/35 bg-[#070f20] text-center">
          <div className="relative h-36 w-full overflow-hidden bg-[#060c18]">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/file_000000005eb891f5bbf826260bed0ab7_4ba5157b.png`}
              alt="F.E.S Navidad — personaje oficial con gorro de Santa Claus, bufanda roja y verde, chaleco negro F.E.S, autos decorados, árbol y muñeco de nieve"
              className="h-full w-full object-cover object-top"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#070f20] to-transparent"
              aria-hidden="true"
            />
          </div>
          <div className="px-4 pb-4 pt-1">
            <p className="font-display text-base font-bold tracking-[0.14em] text-[#f5c056]">
              F.E.S
            </p>
            <p className="mt-1 text-sm font-semibold text-[#fdf8ec]">
              {FULL_MESSAGE}
            </p>
            <p className="mt-0.5 text-xs text-[#b8c7e0]">
              {COMMUNITY_LINE}
            </p>
            <p className="mt-1.5 text-[11px] font-medium tracking-[0.12em] text-[#f5c056]/90">
              {CREATOR_CREDIT}
            </p>
          </div>
        </div>

        {/* Direct URL Field */}
        <div className="mt-4">
          <label htmlFor="share-link-input" className="block text-xs font-medium text-[#c9d7ee]">
            Enlace de la experiencia
          </label>
          <input
            id="share-link-input"
            type="text"
            readOnly
            value={payload.url}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#070d1c] px-3 py-2.5 text-xs text-[#f0f5ff] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5c056]"
          />
        </div>

        {statusMessage && (
          <p
            role="status"
            className="mt-3 text-xs font-medium text-[#ffe6a8]"
          >
            {statusMessage}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/8 px-4 py-2 text-xs font-semibold text-[#f0f5ff] transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#f5c056]" aria-hidden="true" />
                <span>¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copiar enlace</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#c82333] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#dc2c3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{canNativeShare ? 'Compartir ahora' : 'Copiar para enviar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
