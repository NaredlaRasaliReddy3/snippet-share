// Line-by-line diff using the longest common subsequence.
// Returns a list like [{ t: "same" | "add" | "del", s: "line text" }].
export function diffLines(fromText, toText) {
  const a = fromText.split("\n");
  const b = toText.split("\n");

  if (a.length * b.length > 1500000) return null; // too big, skip the diff

  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ t: "same", s: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ t: "del", s: a[i] });
      i++;
    } else {
      out.push({ t: "add", s: b[j] });
      j++;
    }
  }
  while (i < a.length) out.push({ t: "del", s: a[i++] });
  while (j < b.length) out.push({ t: "add", s: b[j++] });
  return out;
}