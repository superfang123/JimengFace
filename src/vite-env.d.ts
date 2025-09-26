/// <reference types="vite/client" />

// 声明图片模块，让TypeScript能够识别图片导入
declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

interface ImportMetaEnv {
  readonly OSS_ACCESS_KEY_ID: string
  readonly OSS_ACCESS_KEY_SECRET: string
  readonly OSS_REGION: string
  readonly OSS_BUCKET: string
  readonly VOLC_ACCESS_KEY: string
  readonly VOLC_SECRET_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
} 