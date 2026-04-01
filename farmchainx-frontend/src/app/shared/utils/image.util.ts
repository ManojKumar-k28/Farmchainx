import { environment } from '../../../environments/environment';

export function getImageUrl(path?: string): string {
  if (!path) return '/assets/placeholder.png';

  if (path.startsWith('http')) return path;

  // Derive base server URL from apiUrl (by removing /api/v1 or similar suffix)
  const baseUrl = environment.apiUrl.split('/api/')[0];
  return `${baseUrl}${path}`;
}
