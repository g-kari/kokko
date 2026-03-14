const PATTERNS = [
  { name: '電話番号', re: /0\d{1,4}-\d{1,4}-\d{3,4}/g },
  { name: '郵便番号', re: /〒\d{3}-\d{4}/g },
  { name: '会員番号', re: /会員番?号?[：:]\s*[\d\-]+/g },
  { name: 'カード番号', re: /カード番?号?[：:]\s*[\d\-]+/g },
  { name: '長い数字列', re: /\b\d{10,}\b/g },
];

export function applyPrivacyFilter(text: string): { filtered: string; removedCount: number } {
  let filtered = text;
  let removedCount = 0;

  for (const { name, re } of PATTERNS) {
    const matches = filtered.match(re);
    if (matches) {
      removedCount += matches.length;
      console.log(`[Privacy] ${name} を${matches.length}件除去`);
      filtered = filtered.replace(re, '[FILTERED]');
    }
  }

  console.log(`[Privacy] フィルタリング完了: ${removedCount}件除去`);
  return { filtered, removedCount };
}
