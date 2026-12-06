export declare const DEFAULT_SELECTOR: string;
export declare function isUyghurText(text: string, options?: { threshold?: number }): boolean;
export declare function markUyghur(
  root?: ParentNode | null,
  options?: { selector?: string; dir?: boolean; threshold?: number },
): Element[];
