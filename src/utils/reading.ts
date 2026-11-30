export function readingTime(body: string): number {
  const cjk = (body.match(/[\u3400-\u9fff]/g) ?? []).length;
  const latin = (body.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;

  return Math.max(1, Math.ceil(cjk / 300 + latin / 200));
}
