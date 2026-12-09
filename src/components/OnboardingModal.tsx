import React, { useState } from 'react';
import { TenantInfo } from '../types';
import { Lang, t } from '../i18n';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onMapFolder: (tenant: TenantInfo) => void;
  firstTenant: TenantInfo | null;
  lang: Lang;
}

// Boas-vindas de primeira abertura: sem ela, quem baixa o app vê 8 consoles
// com 0 ROMS e nada explica o que fazer. 3 passos curtos, aparece uma vez só
// (localStorage `capivara_onboarding_seen`).
export const OnboardingModal: React.FC<Props> = ({ isOpen, onClose, onMapFolder, firstTenant, lang }) => {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const steps = [
    {
      emoji: '👋',
      title: t('ob_welcome_title', lang),
      text: t('ob_welcome_text', lang),
    },
    {
      emoji: '📂',
      title: t('ob_map_title', lang),
      text: t('ob_map_text', lang),
    },
    {
      emoji: '🖼️',
      title: t('ob_done_title', lang),
      text: t('ob_done_text', lang),
    },
  ];
  const current = steps[step];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-cyan-500/40 rounded-3xl p-6 md:p-8 max-w-md w-full space-y-5 shadow-2xl">
        <div className="text-center space-y-3">
          <div className="text-5xl">{current.emoji}</div>
          <h3 className="font-extrabold text-xl text-white">{current.title}</h3>
          <p className="text-sm text-zinc-400 leading-relaxed">{current.text}</p>
        </div>

        <div className="flex justify-center space-x-1.5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full ${i === step ? 'bg-cyan-500' : 'bg-zinc-700'}`}
            />
          ))}
        </div>

        <div className="space-y-2">
          {step === 0 && (
            <button
              onClick={() => setStep(1)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-black font-extrabold text-sm uppercase tracking-wider shadow-lg active:scale-95 transition-transform"
            >
              {t('ob_continue', lang)}
            </button>
          )}
          {step === 1 && (
            <>
              <button
                onClick={() => {
                  if (firstTenant) onMapFolder(firstTenant);
                  else onClose();
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-black font-extrabold text-sm uppercase tracking-wider shadow-lg active:scale-95 transition-transform"
              >
                📂 {t('ob_map_button', lang)}
              </button>
              <button
                onClick={() => setStep(2)}
                className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider border border-white/10 active:scale-95 transition-transform"
              >
                {t('ob_map_later', lang)}
              </button>
            </>
          )}
          {step === 2 && (
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-black font-extrabold text-sm uppercase tracking-wider shadow-lg active:scale-95 transition-transform"
            >
              ▶ {t('ob_start', lang)}
            </button>
          )}
          {step !== 2 && (
            <button
              onClick={onClose}
              className="w-full py-1 text-[11px] font-mono text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {t('ob_skip', lang)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
