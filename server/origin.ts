export function requestOrigin(request: { headers: Record<string, unknown> }): string {
  const hostHeader = request.headers.host;
  const host = typeof hostHeader === 'string' && hostHeader ? hostHeader : 'localhost:8000';
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (!isLocal) return `https://${host}`;
  const forwarded = request.headers['x-forwarded-proto'];
  const proto = typeof forwarded === 'string' && forwarded.split(',')[0].trim() === 'https' ? 'https' : 'http';
  return `${proto}://${host}`;
}
