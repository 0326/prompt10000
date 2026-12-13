interface ManagedDatabase {
  alias: string;
  url: string;
  anon_key: string;
  token: string;
}

function getDatabase(alias = 'primary'): ManagedDatabase | null {
  const raw = process.env.TRAE_MANAGED_DATABASES;
  if (!raw) return null;
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error('Database configuration is invalid.');
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Database configuration is invalid.');
  }
  const record = payload as { version?: unknown; databases?: unknown };
  if (record.version !== 1 || !Array.isArray(record.databases)) {
    throw new Error('Database configuration is unsupported.');
  }
  const matches = record.databases.filter(
    (item): item is ManagedDatabase =>
      Boolean(item) && typeof item === 'object' && (item as { alias?: unknown }).alias === alias,
  );
  if (matches.length !== 1) throw new Error(`Database alias is unavailable: ${alias}`);
  const database = matches[0];
  if (!database.url || !database.anon_key || !database.token) {
    throw new Error('Database configuration is incomplete.');
  }
  return database;
}

export function databaseConfigured(): boolean {
  return Boolean(process.env.TRAE_MANAGED_DATABASES);
}

export async function databaseFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const database = getDatabase();
  if (!database) throw new Error('Database is not configured.');
  const response = await fetch(new URL(path, database.url), {
    ...init,
    headers: {
      Accept: 'application/json',
      apikey: database.anon_key,
      Authorization: `Bearer ${database.token}`,
      ...init.headers,
    },
  });
  if (!response.ok) throw new Error(`Database request failed: ${response.status}`);
  return response;
}
