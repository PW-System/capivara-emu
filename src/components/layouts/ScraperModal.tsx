import React, { useState, useEffect, useRef } from 'react';
import { GameScraperService } from '../../services/GameScraperService';

export interface ScraperGame {
  id: string;
  title: string;
  fileName: string;
  tenantId: string;
  color: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  games: ScraperGame[];
}

// Antes este modal era só uma animação com números inventados (20/50/80/100%
// e contagens fixas) e não baixava capa nenhuma. Agora ele baixa de verdade:
// cada jogo passa pelo download único do GameScraperService (cache local) e
// o progresso mostrado é real — baixadas, em cache e sem capa.
export const ScraperModal: React.FC<Props> = ({ isOpen, onClose, onComplete, games }) => {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Preparando...');
  const [downloaded, setDownloaded] = useState(0);
  const [cached, setCached] = useState(0);
  const [missing, setMissing] = useState(0);

  // Congela a lista no momento em que o modal abre (a prop muda de identidade a cada render).
  const gamesRef = useRef(games);
  gamesRef.current = games;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setProgress(0);
    setDownloaded(0);
    setCached(0);
    setMissing(0);

    const run = async () => {
      const list = gamesRef.current;
      if (list.length === 0) {
        setStatusText('Nenhum jogo na biblioteca para buscar capa.');
        setProgress(100);
        setTimeout(() => { if (!cancelled) { onComplete(); onClose(); } }, 800);
        return;
      }
      let doneDownloaded = 0;
      let doneCached = 0;
      let doneMissing = 0;
      for (let i = 0; i < list.length; i++) {
        if (cancelled) return;
        const g = list[i];
        setStatusText(`Buscando capa ${i + 1}/${list.length} — ${g.title}`);
        const { downloaded: wasDownloaded, fromCache, missing } = await GameScraperService.ensureCover(
          g.id, g.title, g.fileName, g.tenantId, g.color
        );
        if (cancelled) return;
        if (wasDownloaded) { doneDownloaded++; setDownloaded(doneDownloaded); }
        else if (missing) { doneMissing++; setMissing(doneMissing); }
        else if (fromCache) { doneCached++; setCached(doneCached); }
        else { doneMissing++; setMissing(doneMissing); }
        setProgress(Math.round(((i + 1) / list.length) * 100));
      }
      setStatusText('Download de capas concluído com sucesso!');
      setTimeout(() => {
        if (!cancelled) {
          onComplete();
          onClose();
        }
      }, 800);
    };

    run();
    return () => { cancelled = true; };
  }, [isOpen, onComplete, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
      <div className="bg-zinc-900 border border-cyan-500/40 rounded-t-3xl sm:rounded-3xl rounded-b-none sm:rounded-b-3xl p-6 md:p-8 max-w-md w-full space-y-5 shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xl border border-cyan-500/40">
            🌐
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-white">Auto Cover Scraper Engine</h3>
            <p className="text-xs font-mono text-cyan-400">GitHub Libretro Thumbnails • download único</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono gap-2">
            <span className="text-zinc-300 truncate">{statusText}</span>
            <span className="text-cyan-400 font-bold shrink-0">{progress}%</span>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden border border-white/10 p-0.5">
            <div
              className="bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="bg-black/50 rounded-2xl p-4 border border-white/5 space-y-1 text-xs font-mono text-zinc-400">
          <div className="flex justify-between">
            <span>Baixadas agora:</span>
            <span className="text-emerald-400 font-bold">{downloaded} arquivos</span>
          </div>
          <div className="flex justify-between">
            <span>Já estavam no aparelho:</span>
            <span className="text-cyan-300 font-bold">{cached} arquivos</span>
          </div>
          <div className="flex justify-between">
            <span>Sem capa encontrada:</span>
            <span className="text-zinc-300 font-bold">{missing} arquivos</span>
          </div>
          <div className="flex justify-between">
            <span>Cache local:</span>
            <span className="text-zinc-300">IndexedDB • download único</span>
          </div>
        </div>

        <p className="text-[11px] font-mono text-zinc-500 text-center">
          Aguarde o término para atualizar as artes da sua biblioteca automaticamente.
        </p>
      </div>
    </div>
  );
};
