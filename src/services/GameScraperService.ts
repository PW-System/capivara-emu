// GameScraperService v5.0 — Capas com download único + GitHub como fonte
// O servidor thumbnails.libretro.com está OFFLINE (índice vazio, tudo 404 —
// verificado em 2026-12-08), então a fonte principal agora é o GitHub
// libretro-thumbnails (raw.githubusercontent.com, com CORS liberado).
// Cada capa é baixada UMA vez e guardada em bytes no IndexedDB
// (CoverCacheService): nas próximas aberturas não há download nenhum.
// O ScraperModal mostra o progresso REAL desse download.

import { GAME_NAMES } from '../data/gameNames';
import { CoverCacheService } from './CoverCacheService';

export class GameScraperService {
  // ── ROM Name Cleaner ──────────────────────────────────────────────────────
  public static cleanRomName(fileName: string): string {
    let clean = fileName.replace(/\.[^/.]+$/, '');    // Remove extension

    // OFFLINE TRANSLATION DICTIONARY: Verifica se a ROM (qualquer console) possui um nome real mapeado
    // 1. Direct O(1) Dictionary Lookup (Fastest)
    if (GAME_NAMES[clean]) {
      return GAME_NAMES[clean];
    }

    // 2. "God-Tier" Fuzzy Match Fallback
    // If the user's rom is "AAAHH!!! Real Monsters (U).smc", the dictionary lookup misses
    // because the LibRetro key expects the No-Intro format or the exact short zip name.
    // We strip all tags to get a pure base name and search all 16k values.
    const pureBaseName = fileName
      .replace(/\.[^/.]+$/, '') // Remove extension
      .replace(/_/g, ' ')       // Remove underscores
      .replace(/\([^)]*\)/g, '') // Strip (U), (USA), etc.
      .replace(/\[[^\]]*\]/g, '') // Strip [!], [h], etc.
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    if (pureBaseName.length > 3) {
      const matches: string[] = [];
      const allValues = Object.values(GAME_NAMES);
      for (let i = 0; i < allValues.length; i++) {
        const valLower = allValues[i].toLowerCase();
        // Exact prefix match is safest. E.g. "aaahh!!! real monsters" matches "Aaahh!!! Real Monsters (USA)"
        if (valLower.startsWith(pureBaseName) || valLower.includes(`${pureBaseName} (`)) {
          matches.push(allValues[i]);
        }
      }
      if (matches.length > 0) return this.pickBestTitleMatch(matches);
    }

    // 3. Absolute Fallback: Return standard cleaned name
    clean = clean.replace(/_/g, ' ');                  // Underscores to spaces
    clean = clean.replace(/\s+/g, ' ');                // Collapse spaces
    return clean.trim();
  }

  // Entre vários nomes que começam igual, prefere a versão canônica:
  // (USA) > (World) > (Europe) > (Japan), e nunca um hack/proto/bootleg
  // quando existe a versão normal. Antes, o primeiro da lista vencia —
  // e "Chrono Trigger (Hack, Italian v1.2)" ganhava de "(USA)".
  private static pickBestTitleMatch(matches: string[]): string {
    const score = (name: string): number => {
      let s = 0;
      if (/hack|proto|bootleg|translation|beta/i.test(name)) s -= 50;
      if (/\(USA[,)]/.test(name)) s += 10;
      else if (/\(World[,)]/.test(name)) s += 6;
      else if (/\(Europe[,)]/.test(name)) s += 4;
      else if (/\(Japan[,)]/.test(name)) s += 2;
      s -= Math.min(name.length, 60) / 10; // desempate: nome mais curto
      return s;
    };
    return matches.slice().sort((a, b) => score(b) - score(a))[0];
  }

  // ── Custom Cover API (user override) ─────────────────────────────────────
  public static getCustomCover(gameId: string): string | null {
    return localStorage.getItem(`custom_boxart_${gameId}`) ?? null;
  }

  public static setCustomCover(gameId: string, base64: string): void {
    try {
      localStorage.setItem(`custom_boxart_${gameId}`, base64);
    } catch (e) {
      console.warn('[GameScraper] LocalStorage full, could not save custom cover');
    }
  }

  public static clearCustomCover(gameId: string): void {
    localStorage.removeItem(`custom_boxart_${gameId}`);
  }

  // ── SVG Fallback Generator ────────────────────────────────────────────────
  // Sem o título gigante: o título já aparece no overlay da capa no app.
  // Antes o SVG repetia o nome e brigava com o título da interface.
  public static generateFallbackCover(title: string, color: string): string {
    const svg = `<svg width="300" height="420" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0a0a0f" />
          <stop offset="100%" stop-color="${color}44" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)" />
      <rect width="100%" height="4" fill="${color}" y="0" />
      <text x="50%" y="46%" font-family="system-ui,sans-serif" font-size="60" fill="#ffffff10" text-anchor="middle" dominant-baseline="middle">🎮</text>
      <text x="50%" y="62%" font-family="monospace" font-size="10" fill="${color}99" text-anchor="middle">CAPIVARA EMU</text>
    </svg>`;
    return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
  }

  // ── Libretro System Mapping ────────────────────────────────────────────────
  private static getLibretroSystemName(tenantId?: string): string | null {
    switch (tenantId) {
      case 'SNES_SNES9X': return 'Nintendo - Super Nintendo Entertainment System';
      case 'GENESIS_GENPLUSGX': return 'Sega - Mega Drive - Genesis';
      case 'PS1_PCSX': return 'Sony - PlayStation';
      case 'N64_MUPEN64PLUS': return 'Nintendo - Nintendo 64';
      case 'GBA_MGBA': return 'Nintendo - Game Boy Advance';
      case 'MS3_TECTOY': return 'Sega - Master System - Mark III';
      case 'NEOGEO_FBNEO': return 'FBNeo - Arcade Games';
      case 'DREAMCAST_FLYCAST': return 'Sega - Dreamcast';
      case 'PSP_PPSSPP': return 'Sony - PlayStation Portable';
      case 'NDS_MELONDS': return 'Nintendo - Nintendo DS';
      case 'GBC_GEARBOY': return 'Nintendo - Game Boy Color';
      default: return null;
    }
  }

  // Repositório GitHub correspondente (nomes com _-_ — verificado em 2026-12-08).
  // É a fonte principal de capas, já que thumbnails.libretro.com está offline.
  private static getGithubRepoName(tenantId?: string): string | null {
    switch (tenantId) {
      case 'SNES_SNES9X': return 'Nintendo_-_Super_Nintendo_Entertainment_System';
      case 'GENESIS_GENPLUSGX': return 'Sega_-_Mega_Drive_-_Genesis';
      case 'PS1_PCSX': return 'Sony_-_PlayStation';
      case 'N64_MUPEN64PLUS': return 'Nintendo_-_Nintendo_64';
      case 'GBA_MGBA': return 'Nintendo_-_Game_Boy_Advance';
      case 'MS3_TECTOY': return 'Sega_-_Master_System_-_Mark_III';
      case 'NEOGEO_FBNEO': return 'FBNeo_-_Arcade_Games';
      case 'DREAMCAST_FLYCAST': return 'Sega_-_Dreamcast';
      case 'PSP_PPSSPP': return 'Sony_-_PlayStation_Portable';
      case 'NDS_MELONDS': return 'Nintendo_-_Nintendo_DS';
      case 'GBC_GEARBOY': return 'Nintendo_-_Game_Boy_Color';
      default: return null;
    }
  }

  // Variações do nome para tentar, em ordem de probabilidade de existir.
  private static getTitleVariants(title: string, fileName: string): string[] {
    const strip = (s: string) => s.replace(/\s*\(.*?\)\s*/g, '').replace(/\s*\[.*?\]\s*/g, '').trim();
    const baseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const cleanTitle = strip(title);
    const cleanBase = strip(baseName);
    const firstWords = cleanTitle.split(' ').slice(0, 3).join(' ');
    const variants = [
      title,
      cleanTitle,
      cleanTitle ? `${cleanTitle} (USA)` : '',
      cleanTitle ? `${cleanTitle} (USA, Europe)` : '',
      cleanTitle ? `${cleanTitle} (World)` : '',
      cleanTitle ? `${cleanTitle} (Europe)` : '',
      cleanTitle ? `${cleanTitle} (Japan, USA)` : '',
      baseName,
      cleanBase,
      firstWords,
      firstWords ? `${firstWords} (USA)` : '',
    ];
    // Deduplica preservando a ordem, sem vazios
    return [...new Set(variants.map((v) => v.trim()).filter((v) => v.length > 3))];
  }

  // Escada completa de URLs candidatas: GitHub primeiro, libretro depois
  // (caso o servidor oficial volte). Cada host tenta todas as variações.
  public static getCoverCandidates(tenantId: string | undefined, title: string, fileName: string): string[] {
    const variants = this.getTitleVariants(title, fileName);
    const urls: string[] = [];
    const repo = this.getGithubRepoName(tenantId);
    if (repo) {
      for (const v of variants) {
        urls.push(`https://raw.githubusercontent.com/libretro-thumbnails/${repo}/master/Named_Boxarts/${encodeURIComponent(v)}.png`);
      }
    }
    const systemName = this.getLibretroSystemName(tenantId);
    if (systemName) {
      const encodedSystem = encodeURIComponent(systemName);
      for (const v of variants) {
        urls.push(`https://thumbnails.libretro.com/${encodedSystem}/Named_Boxarts/${encodeURIComponent(v)}.png`);
      }
    }
    return urls;
  }

  // ── Download único ────────────────────────────────────────────────────────
  // Resolve a capa de um jogo para uma URL usável num <img>:
  // 1. já baixada antes -> sai do IndexedDB, zero rede;
  // 2. confirmada sem capa -> SVG direto, zero rede (re-tenta após 30 dias);
  // 3. senão baixa da escada de candidatos, guarda os bytes e usa a partir daí.
  public static async ensureCover(
    gameId: string,
    title: string,
    fileName: string,
    tenantId: string | undefined,
    tenantColor: string
  ): Promise<{ src: string; fromCache: boolean; downloaded: boolean; missing: boolean }> {
    const fallback = this.generateFallbackCover(title, this.resolveColor(tenantColor));
    try {
      const cached = await CoverCacheService.getCover(gameId);
      if (cached instanceof Blob) {
        return { src: CoverCacheService.objectUrlFor(gameId, cached), fromCache: true, downloaded: false, missing: false };
      }
      if (cached === null) {
        return { src: fallback, fromCache: false, downloaded: false, missing: true };
      }
      for (const url of this.getCoverCandidates(tenantId, title, fileName)) {
        try {
          const res = await fetch(url);
          const type = res.headers.get('content-type') || '';
          if (!res.ok || !type.startsWith('image/')) continue;
          const blob = await res.blob();
          if (blob.size < 1024) continue; // 404 disfarçado de imagem minúscula
          CoverCacheService.revokeObjectUrl(gameId);
          await CoverCacheService.saveCover(gameId, blob);
          return { src: CoverCacheService.objectUrlFor(gameId, blob), fromCache: false, downloaded: true, missing: false };
        } catch {
          continue; // tenta o próximo candidato
        }
      }
      await CoverCacheService.markMissing(gameId);
      return { src: fallback, fromCache: false, downloaded: false, missing: true };
    } catch (e) {
      console.warn('[GameScraper] falha ao resolver capa, usando fallback', e);
      return { src: fallback, fromCache: false, downloaded: false, missing: false };
    }
  }

  private static resolveColor(tenantColor: string): string {
    let cleanColor = tenantColor;
    if (!cleanColor.startsWith('#')) {
      if (cleanColor.includes('red')) cleanColor = '#ef4444';
      else if (cleanColor.includes('blue')) cleanColor = '#3b82f6';
      else if (cleanColor.includes('indigo')) cleanColor = '#6366f1';
      else if (cleanColor.includes('emerald')) cleanColor = '#10b981';
      else if (cleanColor.includes('amber')) cleanColor = '#f59e0b';
      else if (cleanColor.includes('purple')) cleanColor = '#a855f7';
      else cleanColor = '#3b82f6';
    }
    return cleanColor;
  }

  // ── Main Public Method ─────────────────────────────────────────────────────
  public static async scrapeBoxart(
    fileName: string,
    tenantColor: string,
    tenantId?: string,
    gameId?: string
  ): Promise<{ title: string; coverUrl: string }> {
    const title = this.cleanRomName(fileName);
    const resolvedGameId = gameId ?? fileName;

    // 1. Custom user override wins always
    const custom = this.getCustomCover(resolvedGameId);
    if (custom) return { title, coverUrl: custom };

    // 2. Download único (cache local) — GitHub primeiro, libretro depois
    const { src } = await this.ensureCover(resolvedGameId, title, fileName, tenantId, tenantColor);
    return { title, coverUrl: src };
  }

  // ── Helper para a cadeia onError do <img> (rede de segurança) ─────────
  // retryCount 1..N percorre a mesma escada do ensureCover.
  public static getNextBoxartFallback(tenantId: string, title: string, fileName: string, retryCount: number): string | null {
    const candidates = this.getCoverCandidates(tenantId, title, fileName);
    return candidates[retryCount - 1] ?? null;
  }

  // ── Cache Mechanism (compat: URL em localStorage, usado pelos layouts) ──
  public static getCachedUrl(gameId: string): string | null {
    return localStorage.getItem(`boxart_${gameId}`);
  }

  public static setCachedUrl(gameId: string, url: string) {
    // Only cache libretro URLs, not the SVG data URIs
    if (url.startsWith('http')) {
      localStorage.setItem(`boxart_${gameId}`, url);
    }
  }
}
