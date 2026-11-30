export function formatName(value: string): string {
  return value.replace(
    /[\p{L}\p{M}]+/gu,
    (word: string, offset: number, whole: string) => {
      const before = whole.charAt(offset - 1);
      if (word.length === 1 && (before === "'" || before === "’") && offset > 1) {
        return word.toLowerCase();
      }
      const lower = word.toLowerCase();
      const title = lower.charAt(0).toUpperCase() + lower.slice(1);
      return /^Mc\p{L}{2,}/u.test(title)
        ? "Mc" + title.charAt(2).toUpperCase() + title.slice(3)
        : title;
    }
  );
}
