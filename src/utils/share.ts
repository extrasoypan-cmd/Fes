export const BRAND_NAME = 'F.E.S';
export const MAIN_TITLE = 'FELIZ NAVIDAD';
export const MAIN_SUBTITLE = 'DE PARTE DE TODA LA F.E.S';
export const FULL_MESSAGE = 'Feliz Navidad de parte de toda la F.E.S';
export const COMMUNITY_LINE = 'Una celebración para toda la comunidad F.E.S';
export const CREATOR_BADGE = 'CREATED BY ISAIWAYNE';
export const CREATOR_CREDIT = 'Creado por isaiwayne';

export interface SharePayload {
  title: string;
  text: string;
  url: string;
}

export function buildSharePayload(currentUrl?: string): SharePayload {
  const safeUrl =
    currentUrl && currentUrl.trim().length > 0
      ? currentUrl.trim()
      : 'https://extrasoypan-cmd.github.io/Fes/';

  return {
    title: 'F.E.S — Navidad',
    text: `${FULL_MESSAGE} 🎄✨ ${COMMUNITY_LINE}. ${CREATOR_CREDIT}.`,
    url: safeUrl,
  };
}

export function buildCopyText(payload: SharePayload): string {
  return `${payload.text}\n${payload.url}`;
}
