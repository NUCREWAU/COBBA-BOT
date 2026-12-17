declare module "tesseract.js" {
  export function createWorker(lang: string): Promise<{
    recognize(image: Buffer): Promise<{ data: { text: string } }>;
    terminate(): Promise<void>;
  }>;
}
