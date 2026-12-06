export interface Letter { char: string; joining: 'D' | 'R' }
export interface LetterResult extends Letter { mapped: boolean; joins: boolean; init?: boolean; medi?: boolean; fina?: boolean }
export type Verdict = 'ready' | 'partial' | 'unverified' | 'missing' | 'none';
export interface Decoders { zlib?: (data: Uint8Array) => Promise<Uint8Array>; brotli?: (data: Uint8Array) => Promise<Uint8Array> }
export interface FontReport {
  format: 'TTF' | 'OTF' | 'WOFF' | 'WOFF2';
  family?: string; style?: string; fullName?: string; glyphCount?: number;
  verdict: Verdict;
  letters: LetterResult[];
  missing: { letters: string[]; punctuation: string[]; latin: string[]; cyrillic: string[] };
  joining: { features: string[]; unjoined: string[]; contextual: boolean; lamAlef: boolean };
  /** Present when `text` was passed: its characters the font has no glyph for. */
  text?: { missing: string[] };
}
export declare const LETTERS: Letter[];
export declare const PUNCTUATION: string[];
export declare const LATIN: string[];
export declare const CYRILLIC: string[];
export declare const VERDICTS: Record<Verdict, string>;
export declare class FontError extends Error {}
export declare function checkFont(bytes: ArrayBuffer | Uint8Array, options?: { decoders?: Decoders; text?: string }): Promise<FontReport>;
export declare function browserDecoders(): Decoders;
export declare function nodeDecoders(): Promise<Decoders>;
