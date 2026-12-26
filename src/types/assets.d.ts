/**
 * Asset-Modul-Deklarationen für Metro-Assets, die per `import` eingebunden
 * werden (sie werden zur Build-Zeit zu Asset-IDs/Objekten).
 */

declare module '*.bin' {
  /** Metro-Asset-ID (vgl. metro.config.js → assetExts). */
  const assetId: number;
  export default assetId;
}
