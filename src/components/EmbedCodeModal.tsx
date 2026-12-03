import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';

interface EmbedCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleEmbedPreview: () => void;
}

export function EmbedCodeModal({
  isOpen,
  onClose,
  onToggleEmbedPreview,
}: EmbedCodeModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://votre-domaine.com';
  const embedUrl = `${baseUrl}/?embed=true`;
  const iframeSnippet = `<iframe
  src="${embedUrl}"
  title="Natura · Atelier 3D Interactif"
  width="100%"
  height="680"
  style="border:0;border-radius:16px;overflow:hidden;"
  allow="microphone"
  loading="lazy"
></iframe>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(iframeSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted sandbox; ignore silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C1A16]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="embed-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#1C1A16]/12 bg-[#FAF7F2] p-6 text-[#1C1A16] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B665B]">
              Intégration sur votre site existant
            </p>
            <h2 id="embed-modal-title" className="font-display text-2xl font-semibold">
              Intégrer la fenêtre 3D interactive
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre d'intégration"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1C1A16]/12 text-[#1C1A16] transition-colors hover:bg-[#EAE4D8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#4A463E]">
          Collez ce code dans votre site existant pour afficher directement l’atelier 3D sans barre
          de navigation, avec les séquences vidéo interactives et les réponses vidéo par IA.
        </p>

        <pre className="mt-4 overflow-x-auto rounded-xl border border-[#1C1A16]/10 bg-[#211F1B] p-4 font-mono-tabular text-xs leading-relaxed text-[#F2EDE4]">
          <code>{iframeSnippet}</code>
        </pre>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onToggleEmbedPreview();
              onClose();
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#1C1A16]/15 bg-[#EFECE5] px-4 py-2 text-xs font-medium text-[#1C1A16] transition-colors hover:bg-[#E4DEC9]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Tester le mode intégré
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#4B5A2B] px-4 py-2 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#3C4921]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Code copié' : 'Copier le code iframe'}
          </button>
        </div>
      </div>
    </div>
  );
}
