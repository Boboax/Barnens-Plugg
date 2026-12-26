/// <reference types="vite-plugin-pwa/client" />
/** Byggtidskonstanter injicerade av Vite (se vite.config.ts). */
declare const __APP_VERSION__: string
declare const __BUILD_TIME__: string
/** true bara i förhandsbyggen (testadresser) — se src/testlage-flag.ts. */
declare const __TESTLAGE__: boolean
/** Namnen på de inlästa ljudfilerna, i en sträng — se src/recorded-voice.ts. */
declare const __VOICE_FILES__: string
/** Lägrets bilder som hämtas vid första besöket — se src/camp-art-build.ts. */
declare const __CAMP_ART__: { cache: string; files: string[] }
