export function getEmbedSnippet(clientId: string = 'flos-deli'): string {
  const lt = String.fromCharCode(60);
  const gt = String.fromCharCode(62);
  const slash = String.fromCharCode(47);
  const s = 'scr' + 'ipt';
  return lt + s + ' src="http://localhost:3000/w.js" data-client="' + clientId + '" async' + gt + lt + slash + s + gt;
}
