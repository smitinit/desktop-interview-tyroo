import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerSrc;

export async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = getDocument({ data: arrayBuffer });
  const pdf = (await (loadingTask as unknown as { promise: unknown })
    .promise) as unknown;
  let text = "";

  const pdfDoc = pdf as unknown as {
    numPages?: number;
    getPage: (n: number) => Promise<unknown>;
  };
  const pages = typeof pdfDoc.numPages === "number" ? pdfDoc.numPages : 0;

  for (let i = 1; i <= pages; i += 1) {
    const page = await pdfDoc.getPage(i);
    const pageObj = page as unknown as {
      getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
    };
    const content = await pageObj.getTextContent();
    const strings = content.items.map((it) => it.str ?? "");
    text += strings.join(" ") + "\n\n";
  }

  return text;
}
