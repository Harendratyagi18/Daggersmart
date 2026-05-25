/**
 * Cross-platform download utility for web and Capacitor native apps.
 * Falls back to browser download when not running in Capacitor.
 */

export async function nativeDownload(blob: Blob, filename: string): Promise<void> {
  try {
    // Dynamic import to avoid bundling issues when Capacitor isn't installed
    const { Capacitor } = await import('@capacitor/core');

    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');

      // Convert blob to base64
      const base64 = await blobToBase64(blob);

      await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Documents,
      });

      // Optionally notify user
      console.log(`File saved to Documents/${filename}`);
      return;
    }
  } catch {
    // Capacitor not available — fall through to browser download
  }

  // Browser fallback
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g. "data:text/csv;base64,")
      resolve(result.split(',')[1] || result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
