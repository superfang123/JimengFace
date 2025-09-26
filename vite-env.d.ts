/// <reference types="vite/client" />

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