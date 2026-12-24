
export type Lang = 'ja' | 'en';

/**
 * 文字の辞書。
 *
 * 入れ子にせず、`画面.用途` の平らな鍵にしてある。
 * 入れ子だと型が複雑になるわりに、探すときは結局いちばん下まで辿るため。
 *
 * 値が関数のものは、日付や件数を差し込むもの。
 */
export type Dict = Record<string, string | ((...args: never[]) => string)>;
