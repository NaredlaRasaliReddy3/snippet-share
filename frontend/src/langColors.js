const COLORS = {
  python: ["#3776ab", "#1e415e"],
  javascript: ["#c9a900", "#5c4b00"],
  typescript: ["#3178c6", "#1b3f6b"],
  java: ["#e76f00", "#7a3a00"],
  c: ["#5c6bc0", "#2c3470"],
  cpp: ["#00599c", "#002f52"],
  sql: ["#00758f", "#003b49"],
  html: ["#e34c26", "#7a2714"],
  css: ["#2965f1", "#143580"],
  bash: ["#3d9a40", "#1f4f21"],
  json: ["#6d6d6d", "#2b2b2b"],
  plaintext: ["#5a5a5a", "#242424"],
};

export function langGradient(lang) {
  const key = String(lang || "plaintext").toLowerCase();
  if (COLORS[key]) {
    return `linear-gradient(135deg, ${COLORS[key][0]}, ${COLORS[key][1]})`;
  }
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${hash}, 60%, 42%), hsl(${(hash + 40) % 360}, 60%, 22%))`;
}