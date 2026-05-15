/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LIVEKIT_URL: string;
  readonly VITE_API_URL: string;
  readonly VITE_AGENT_NAME: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
