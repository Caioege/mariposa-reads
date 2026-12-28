/**
 * Detecta se o usuário está em um dispositivo iOS (iPhone, iPad ou iPod).
 * Também respeita `?ios=1` na URL para testar visualmente o botão da Apple no desktop.
 */
export function isIosDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('ios') === '1') return true;
  if (params.get('ios') === '0') return false;

  const ua = navigator.userAgent || '';
  const classicIos = /iPhone|iPad|iPod/i.test(ua);
  // iPadOS 13+ se identifica como Macintosh com múltiplos pontos de toque
  const modernIpad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return classicIos || modernIpad;
}
