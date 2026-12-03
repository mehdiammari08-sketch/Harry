import { useState } from 'react';
import { X } from 'lucide-react';

interface ProductReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToChapter: (chapterId: 'vitamine_e' | 'coulage_maroc' | 'vue_eclatee') => void;
}

export function ProductReferenceModal({
  isOpen,
  onClose,
  onJumpToChapter,
}: ProductReferenceModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C1A16]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-ref-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#1C1A16]/12 bg-[#FAF7F2] text-[#1C1A16] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1C1A16]/10 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#6B665B]">
              Référence Studio · Baume à Lèvres Naturel
            </p>
            <h2 id="product-ref-title" className="font-display text-2xl font-semibold">
              Natura — Photographie &amp; Formule Exacte
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre produit"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1C1A16]/12 text-[#1C1A16] transition-colors hover:bg-[#EAE4D8] focus-visible:outline-2 focus-visible:outline-[#5A6B36]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 items-stretch md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full bg-[#E8E1D5] md:aspect-auto md:h-full">
            {!imgFailed ? (
              <img
                src="/assets/aistudio/1796118634513_f155f608.jpg"
                alt="Pots de baume à lèvres naturel Natura 3g sur pierre travertin"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center bg-[#E4DDD0] p-6 text-center">
                <span className="font-display text-3xl font-semibold text-[#2E2B25]">
                  NATURA
                </span>
                <span className="mt-1 text-xs text-[#6B665B]">
                  Baume à Lèvres Naturel · 3g · Made in Morocco
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between p-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#1C1A16]">
                  Composition certifiée sur l’étiquette
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4A463E]">
                  Formule transparente alliant nutrition végétale marocaine et protection antioxydante.
                </p>
              </div>

              <div className="divide-y divide-[#1C1A16]/10 border-y border-[#1C1A16]/10 text-sm">
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-[#5F5A50]">Origine naturelle</span>
                  <span className="font-mono-tabular font-semibold text-[#4B5A2B]">90 %</span>
                </div>
                <div className="py-2.5 text-xs leading-relaxed text-[#4A463E]">
                  Beurre de Karité · Cire d’Abeille · Huile de Coco
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-[#5F5A50]">Actif protecteur</span>
                  <span className="font-mono-tabular font-semibold text-[#8C6D1F]">
                    10 % Vitamine E
                  </span>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <span className="text-[#5F5A50]">Contenance &amp; Origine</span>
                  <span className="font-mono-tabular font-medium text-[#1C1A16]">
                    3g · Made in Morocco
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onJumpToChapter('vitamine_e');
                  onClose();
                }}
                className="whitespace-nowrap rounded-lg bg-[#4B5A2B] px-4 py-2 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#3C4921]"
              >
                Voir l’ajout Vitamine E en 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  onJumpToChapter('coulage_maroc');
                  onClose();
                }}
                className="whitespace-nowrap rounded-lg border border-[#1C1A16]/15 bg-[#EFECE5] px-4 py-2 text-xs font-medium text-[#1C1A16] transition-colors hover:bg-[#E5DFD3]"
              >
                Voir le coulage au Maroc
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
