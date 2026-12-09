// Formata bytes em "512 KB" / "4.0 MB". O scan nativo devolve o tamanho em
// bytes (DocumentFile.length()); sem ele a UI mostrava "N/A" em todo card.
export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return 'N/A';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}
