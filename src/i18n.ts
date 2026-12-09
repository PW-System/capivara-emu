/**
 * Capivara-Emu — Internationalization (i18n) Engine
 * Supported: 'pt' (Português - Brasil) | 'en' (English - US)
 */

export type Lang = 'pt' | 'en';

export const I18N_DICT = {
  pt: {
    available_emulators: 'Emuladores Disponíveis',
    press_back_exit: 'Pressione voltar novamente para sair',
    gamepad_connected: 'Controle Conectado',
    gamepad_disconnected: 'Controle Desconectado!',
    scraping_done: '✅ Scraping concluído! Artes aplicadas.',
    layout_changed: 'Layout alterado para',
    play_now: 'JOGAR AGORA',
    no_roms: 'Nenhuma ROM encontrada nesta pasta',
    map_roms: 'MAPEAR PASTA DE JOGOS',
    fetch_boxart: 'BUSCAR CAPAS (SCRAPER)',
    back_to_consoles: 'Voltar aos Consoles',
    select_console: 'Selecione um Console',
    quick_saves: 'Saves Rápidos',
    save_state: 'Salvar Estado',
    load_state: 'Carregar Estado',
    autofire_settings: 'Configurar Autofire (Turbo)',
    all_games: 'Todos os Jogos',
    favorites: 'Favoritos',
    search_games: 'Buscar jogos...',
    switch_layout: 'STEAM OS',
    steamos_switch: '⇄ Switch',
    lang_btn: '🇧🇷 PT',
    lang_tooltip: 'Mudar para Inglês (Switch to English)',
    lang_switched: 'Idioma alterado para Português (Brasil)',
    ob_welcome_title: 'Bem-vindo ao Capivara EMU',
    ob_welcome_text: 'Seus jogos retrô num só lugar: 8 consoles clássicos, com capas, saves e suporte a controle.',
    ob_continue: 'Continuar',
    ob_map_title: 'Mapeie sua pasta de ROMs',
    ob_map_text: 'Escolha a pasta onde estão seus jogos. Use apenas ROMs dos seus próprios cartuchos e discos — uma pasta por console.',
    ob_map_button: 'Mapear pasta de ROMs',
    ob_map_later: 'Fazer depois',
    ob_done_title: 'Capas, saves e controle',
    ob_done_text: 'As capas dos jogos baixam sozinhas, uma vez só, e ficam guardadas no aparelho. Seus saves e screenshots ficam no celular — e dá pra jogar com controle Bluetooth.',
    ob_start: 'Começar a jogar',
    ob_skip: 'Pular'
  },
  en: {
    available_emulators: 'Available Emulators',
    press_back_exit: 'Press back again to exit',
    gamepad_connected: 'Gamepad Connected',
    gamepad_disconnected: 'Gamepad Disconnected!',
    scraping_done: '✅ Scraping completed! Box arts applied.',
    layout_changed: 'Layout switched to',
    play_now: 'PLAY NOW',
    no_roms: 'No ROMs found in this folder',
    map_roms: 'MAP ROM FOLDER',
    fetch_boxart: 'FETCH BOX ART (SCRAPER)',
    back_to_consoles: 'Back to Consoles',
    select_console: 'Select a Console',
    quick_saves: 'Quick Saves',
    save_state: 'Save State',
    load_state: 'Load State',
    autofire_settings: 'Configure Autofire (Turbo)',
    all_games: 'All Games',
    favorites: 'Favorites',
    search_games: 'Search games...',
    switch_layout: 'STEAM OS',
    steamos_switch: '⇄ Switch',
    lang_btn: '🇺🇸 EN',
    lang_tooltip: 'Switch to Portuguese (Mudar para Português)',
    lang_switched: 'Language switched to English (US)',
    ob_welcome_title: 'Welcome to Capivara EMU',
    ob_welcome_text: 'Your retro games in one place: 8 classic consoles, with box art, save states and gamepad support.',
    ob_continue: 'Continue',
    ob_map_title: 'Map your ROM folder',
    ob_map_text: 'Choose the folder with your games. Only use ROMs from your own cartridges and discs — one folder per console.',
    ob_map_button: 'Map ROM folder',
    ob_map_later: 'Do it later',
    ob_done_title: 'Box art, saves & gamepad',
    ob_done_text: 'Game covers download automatically, once, and stay saved on your device. Your saves and screenshots stay on your phone — and you can play with a Bluetooth gamepad.',
    ob_start: 'Start playing',
    ob_skip: 'Skip'
  }
};

export function getStoredLang(): Lang {
  const saved = localStorage.getItem('app_lang');
  if (saved === 'en' || saved === 'pt') return saved;
  return 'pt';
}

export function setStoredLang(lang: Lang) {
  localStorage.setItem('app_lang', lang);
}

export function t(key: keyof typeof I18N_DICT['pt'], lang: Lang = getStoredLang()): string {
  const dict = I18N_DICT[lang] || I18N_DICT.pt;
  return dict[key] || key;
}
