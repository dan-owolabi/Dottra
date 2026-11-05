/** Short share links: /s/<10 base62 chars> (ids come from worker/limits.ts newShareId) */
export const SHARE_PATH = /^\/s\/([A-Za-z0-9]{10})\/?$/;

export const shareUrl = (id: string) => `${window.location.origin}/s/${id}`;

/** Editing a shared design makes your own project from it (after sign-in if needed) */
export const editorUrlFor = (id: string) => `/new?s=${encodeURIComponent(id)}`;
