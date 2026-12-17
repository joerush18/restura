// Which uploaded files may be sent to the AI. Pure, so it runs under node --test.

export type MenuFile = { url: string; kind: "image" | "pdf" };

/**
 * Only files in our own Cloudinary account (never any URL the browser names), up to 10 images or
 * one PDF. Images are fetched as JPGs of at most 2000px, which also turns iPhone HEIC into JPG.
 * The kind comes from the file name, not from the browser.
 */
export function cleanFiles(files: unknown, cloud: string): MenuFile[] | null {
  if (!Array.isArray(files) || !files.length || !cloud) return null;
  const base = `https://res.cloudinary.com/${cloud}/image/upload/`;
  const out: MenuFile[] = [];
  for (const f of files) {
    const url = typeof f?.url === "string" ? f.url : "";
    if (!url.startsWith(base) || url.length > 500 || /[\s?#]|\.\./.test(url)) return null;
    const pdf = /\.pdf$/i.test(url);
    out.push(pdf ? { url, kind: "pdf" } : { url: base + "f_jpg,w_2000,c_limit/" + url.slice(base.length), kind: "image" });
  }
  const pdfs = out.filter((f) => f.kind === "pdf").length;
  if (pdfs ? out.length !== 1 : out.length > 10) return null;
  return out;
}
