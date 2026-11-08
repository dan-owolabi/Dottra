import { z } from 'zod';

/**
 * Input rules for every write (SECURITY.md: validate all writes on the server).
 *
 * Designs travel as lz-string `compressToEncodedURIComponent` output, the same encoding
 * share links have always used (src/core/share.ts). The server stores that string as-is and
 * never parses the design: JSON-parsing a 40,000-cell grid would not fit the Free plan's
 * 10 ms CPU budget. The client decodes and validates when it loads a design.
 */

export const LIMITS = {
  nameMax: 80,
  categoryMax: 40,
  /** Compressed design. A full 500×500 grid compresses to well under this */
  designMax: 512 * 1024,
  /** JPEG thumbnail data URL from captureThumbnail (~10–20 KB in practice) */
  thumbnailMax: 64 * 1024,
  presetsPerUser: 500,
  projectsPerUser: 500,
  importBatch: 100,
  /** Whole request body, checked before parsing */
  bodyMax: 600 * 1024,
  importBodyMax: 8 * 1024 * 1024,
} as const;

/** lz-string's URI-safe alphabet */
const LZ_URI = /^[A-Za-z0-9+\-$]+$/;
const JPEG_DATA_URL = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export const design = z.string().min(1).max(LIMITS.designMax).regex(LZ_URI, 'design must be lz-string URI encoding');

export const presetInput = z.object({
  name: z.string().trim().min(1).max(LIMITS.nameMax),
  category: z.string().trim().max(LIMITS.categoryMax).default(''),
  data: design,
  thumbnail: z.string().max(LIMITS.thumbnailMax).regex(JPEG_DATA_URL).optional(),
});
export type PresetInput = z.infer<typeof presetInput>;

const thumbnail = z.string().max(LIMITS.thumbnailMax).regex(JPEG_DATA_URL);
const projectName = z.string().trim().min(1).max(LIMITS.nameMax);

export const projectCreate = z.object({
  // What you make is a "pattern" in the UI (the code and URLs say project)
  name: projectName.default('Untitled pattern'),
  data: design,
  thumbnail: thumbnail.optional(),
});

/** Autosave and rename: any of the three, at least one */
export const projectPatch = z
  .object({ name: projectName.optional(), data: design.optional(), thumbnail: thumbnail.optional() })
  .refine((p) => p.name !== undefined || p.data !== undefined || p.thumbnail !== undefined, 'nothing to update');

export const presetImport = z.object({
  presets: z.array(presetInput).min(1).max(LIMITS.importBatch),
});

export const shareInput = z.object({ payload: design });

/** Share ids: 10 characters of base62 (~59 bits), unguessable */
export const SHARE_ID = /^[A-Za-z0-9]{10}$/;
const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function newShareId(length = 10): string {
  let id = '';
  const bytes = new Uint8Array(length * 2);
  while (id.length < length) {
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      // 248 = 62 × 4: rejecting the rest keeps every character equally likely
      if (b < 248) id += BASE62[b % 62];
      if (id.length === length) break;
    }
  }
  return id;
}
