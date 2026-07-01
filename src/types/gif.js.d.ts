declare module 'gif.js' {
  interface GIFOptions {
    workers?: number;
    quality?: number;
    workerScript?: string;
    repeat?: number;
    background?: string;
    width?: number;
    height?: number;
    transparent?: number | null;
    dither?: boolean | string;
  }
  interface FrameOptions {
    delay?: number;
    copy?: boolean;
    dispose?: number;
  }
  class GIF {
    constructor(options?: GIFOptions);
    addFrame(
      image: HTMLCanvasElement | ImageData | CanvasRenderingContext2D,
      options?: FrameOptions,
    ): void;
    render(): void;
    on(event: 'finished', cb: (blob: Blob) => void): void;
    on(event: 'progress', cb: (p: number) => void): void;
    on(event: 'error', cb: (err: Error) => void): void;
  }
  export default GIF;
}
