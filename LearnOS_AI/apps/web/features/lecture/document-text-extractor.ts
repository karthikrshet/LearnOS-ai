const MAX_SOURCE_CHARACTERS = 48_000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const supportedExtensions = ["pdf", "docx", "pptx", "txt", "md"] as const;

export type SupportedDocumentExtension = (typeof supportedExtensions)[number];
export type ExtractedLectureText = { sourceName: string; text: string; truncated: boolean };

function extensionFor(fileName: string): SupportedDocumentExtension | null {
  const extension = fileName.split(".").pop()?.toLowerCase();
  return supportedExtensions.includes(extension as SupportedDocumentExtension) ? extension as SupportedDocumentExtension : null;
}

function normalizeText(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/[\t ]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function limitText(text: string): { text: string; truncated: boolean } {
  if (text.length <= MAX_SOURCE_CHARACTERS) return { text, truncated: false };
  return { text: `${text.slice(0, MAX_SOURCE_CHARACTERS)}\n\n[Source truncated to fit the study-pack context window.]`, truncated: true };
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
  }
  return pages.join("\n\n");
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

function decodeXmlText(text: string): string {
  return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

async function extractPptx(file: File): Promise<string> {
  const JSZip = (await import("jszip")).default;
  const archive = await JSZip.loadAsync(await file.arrayBuffer());
  const slides = Object.keys(archive.files).filter((path) => /^ppt\/slides\/slide\d+\.xml$/.test(path)).sort((left, right) => Number(left.match(/slide(\d+)/)?.[1]) - Number(right.match(/slide(\d+)/)?.[1]));
  const extracted = await Promise.all(slides.map(async (path) => {
    const xml = await archive.file(path)?.async("text");
    if (!xml) return "";
    return Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g), (match) => decodeXmlText(match[1] ?? "")).join(" ");
  }));
  return extracted.filter(Boolean).join("\n\n");
}

export async function extractLectureText(file: File): Promise<ExtractedLectureText> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose a file smaller than 10 MB.");
  const extension = extensionFor(file.name);
  if (!extension) throw new Error("Supported files are PDF, DOCX, PPTX, TXT, and MD.");

  const source = extension === "pdf" ? await extractPdf(file) : extension === "docx" ? await extractDocx(file) : extension === "pptx" ? await extractPptx(file) : await file.text();
  const normalized = normalizeText(source);
  if (normalized.length < 100) throw new Error("We could not extract enough readable text from that document.");
  const limited = limitText(normalized);
  return { sourceName: file.name, ...limited };
}
