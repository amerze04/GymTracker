export function canShareBackup(file: File): boolean {
  try { return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }); }
  catch { return false; }
}

export async function deliverBackup(file: File, preferShare = true): Promise<boolean> {
  if (preferShare && canShareBackup(file)) {
    try { await navigator.share({ files: [file], title: 'Gym Tracker backup' }); return true; }
    catch (error) {
      if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') return false;
      throw error;
    }
  }
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  try {
    anchor.href = url;
    anchor.download = file.name;
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Safari may start reading the blob after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return true;
}

export function readBackupFile(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read this file.'));
    reader.onerror = () => reject(new Error('Unable to read this file.'));
    reader.readAsText(file);
  });
}
