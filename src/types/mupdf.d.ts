declare module "mupdf" {
  export class Document {
    static openDocument(data: Uint8Array | Buffer, magic: string): Document;
    countPages(): number;
    loadPage(index: number): Page;
  }
  export class Page {
    getBounds(): [number, number, number, number];
    toPixmap(matrix: Matrix, colorspace: ColorSpace, alpha: boolean): Pixmap;
  }
  export class Matrix {
    static scale(x: number, y: number): Matrix;
  }
  export class ColorSpace {
    static DeviceRGB: ColorSpace;
  }
  export class Pixmap {
    asPNG(): Uint8Array;
  }
}
