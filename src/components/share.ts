/** Saves a file to the downloads folder. */
export function saveFile(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
/** On a phone, hands a file to the share menu, which can save it to Files or Drive. Elsewhere it downloads. */
export async function shareFile(file: File): Promise<'shared' | 'saved' | 'cancelled'> {
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  saveFile(file);
  return 'saved';
}
