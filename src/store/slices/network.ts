// Network slice — cell connections, connection style, and blob rendering mode.

export interface MergeConfig {
  enabled:    boolean;
  blobRadius: number;  // 0.3..1.5
  blurAmount: number;  // 0.05..0.8
  color:      string;
}

export const MERGE_DEFAULTS: MergeConfig = {
  enabled:    false,
  blobRadius: 0.7,
  blurAmount: 0.3,
  color:      '#ffffff',
};

export interface BlobConfig {
  enabled:    boolean;
  blobRadius: number;  // 0.3..1.5
  blurAmount: number;  // 0.1..1.0
  color:      string;
}

export const BLOB_DEFAULTS: BlobConfig = {
  enabled:    false,
  blobRadius: 0.7,
  blurAmount: 0.4,
  color:      '#ffffff',
};

export interface ConnectionStyle {
  color:     string;
  opacity:   number;
  thickness: number;
  lineStyle: 'solid' | 'dashed';
  arrow:     boolean;
}

export const CONNECTION_STYLE_DEFAULTS: ConnectionStyle = {
  color:     '#ffffff',
  opacity:   0.3,
  thickness: 1,
  lineStyle: 'solid',
  arrow:     false,
};

export interface NetworkSlice {
  connections:              string[];         // canonical 'rAcA:rBcB' pairs (smaller ID first)
  connectionStyle:          ConnectionStyle;
  connectMode:              'off' | 'connect' | 'disconnect';
  pendingConnectCell:       string | null;
  connectionAwareRotation:  boolean;
  blobConfig:               BlobConfig;
  mergeConfig:              MergeConfig;

  setConnections:                 (c: string[]) => void;
  addConnection:                  (a: string, b: string) => void;
  removeConnection:               (a: string, b: string) => void;
  removeAllConnectionsForCell:    (id: string) => void;
  autoConnect:                    (activeIds: string[]) => void;
  clearConnections:               () => void;
  setConnectionStyle:             (patch: Partial<ConnectionStyle>) => void;
  setConnectMode:                 (mode: 'off' | 'connect' | 'disconnect') => void;
  setPendingConnectCell:          (id: string | null) => void;
  setConnectionAwareRotation:     (v: boolean) => void;
  setBlobConfig:                  (patch: Partial<BlobConfig>) => void;
  setMergeConfig:                 (patch: Partial<MergeConfig>) => void;
}

export const networkDefaults = {
  connections:             [] as string[],
  connectionStyle:         { ...CONNECTION_STYLE_DEFAULTS },
  connectMode:             'off' as const,
  pendingConnectCell:      null as string | null,
  connectionAwareRotation: false,
  blobConfig:              { ...BLOB_DEFAULTS },
  mergeConfig:             { ...MERGE_DEFAULTS },
};

// ── Helpers ────────────────────────────────────────────────────────────────

/** Returns a canonical edge string with the lexicographically-smaller ID first. */
export function canonicalEdge(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Parse a canonical edge string into [idA, idB]. */
export function parseEdge(edge: string): [string, string] {
  const idx = edge.indexOf(':');
  return [edge.slice(0, idx), edge.slice(idx + 1)];
}

/** Parse a cell ID 'r${row}c${col}' → [row, col]. */
export function parseCellId(id: string): [number, number] {
  const m = /^r(\d+)c(\d+)$/.exec(id);
  return m ? [parseInt(m[1]!, 10), parseInt(m[2]!, 10)] : [0, 0];
}
