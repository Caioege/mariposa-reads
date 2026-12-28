import crypto from 'node:crypto';

interface JwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
  use?: string;
}

interface JwksCacheEntry {
  keys: JwkKey[];
  expiresAt: number;
}

const jwksCache = new Map<string, JwksCacheEntry>();
const JWKS_TTL_MS = 1000 * 60 * 60; // 1 hora

async function fetchJwks(jwksUrl: string): Promise<JwkKey[]> {
  const cached = jwksCache.get(jwksUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.keys;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(jwksUrl, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Falha ao buscar chaves públicas (${res.status}).`);
    }
    const data = (await res.json()) as { keys?: JwkKey[] };
    const keys = data.keys ?? [];
    jwksCache.set(jwksUrl, { keys, expiresAt: Date.now() + JWKS_TTL_MS });
    return keys;
  } finally {
    clearTimeout(timeout);
  }
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

function decodeBase64Url(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64');
}

export interface VerifiedOAuthPayload {
  sub: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
  picture?: string;
}

async function verifyRs256JwtWithJwks(
  idToken: string,
  jwksUrl: string,
  expectedIssuers: string[],
  expectedAudience?: string,
): Promise<VerifiedOAuthPayload> {
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Token OAuth malformado.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    sub?: string;
    iss?: string;
    aud?: string | string[];
    exp?: number;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
    picture?: string;
  };

  try {
    header = decodeBase64UrlJson(headerB64);
    payload = decodeBase64UrlJson(payloadB64);
  } catch {
    throw new Error('Não foi possível decodificar o token OAuth.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritmo ou identificador de chave inválido no token.');
  }

  const keys = await fetchJwks(jwksUrl);
  const matchingKey = keys.find((k) => k.kid === header.kid);
  if (!matchingKey) {
    throw new Error('Chave pública correspondente ao token não encontrada.');
  }

  const publicKey = crypto.createPublicKey({
    key: matchingKey as unknown as crypto.JsonWebKey,
    format: 'jwk',
  });

  const signedContent = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = decodeBase64Url(signatureB64);

  const isValid = crypto.verify('RSA-SHA256', signedContent, publicKey, signature);
  if (!isValid) {
    throw new Error('Assinatura criptográfica do token inválida.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp < nowSec) {
    throw new Error('Token OAuth expirado.');
  }

  if (!payload.iss || !expectedIssuers.includes(payload.iss)) {
    throw new Error('Emissor (iss) do token não confere.');
  }

  if (expectedAudience) {
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audiences.includes(expectedAudience)) {
      throw new Error('Audiência (aud) do token não confere com este app.');
    }
  }

  if (!payload.sub) {
    throw new Error('Identificador de usuário (sub) ausente no token.');
  }

  return {
    sub: payload.sub,
    email: payload.email,
    emailVerified: payload.email_verified === true || payload.email_verified === 'true',
    name: payload.name,
    picture: payload.picture,
  };
}

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedOAuthPayload> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || undefined;
  return verifyRs256JwtWithJwks(
    idToken,
    'https://www.googleapis.com/oauth2/v3/certs',
    ['https://accounts.google.com', 'accounts.google.com'],
    clientId,
  );
}

export async function verifyAppleIdToken(
  idToken: string,
  fallbackName?: string,
  fallbackEmail?: string,
): Promise<VerifiedOAuthPayload> {
  const clientId = process.env.APPLE_CLIENT_ID?.trim() || undefined;
  const verified = await verifyRs256JwtWithJwks(
    idToken,
    'https://appleid.apple.com/auth/keys',
    ['https://appleid.apple.com'],
    clientId,
  );

  return {
    ...verified,
    name: verified.name || fallbackName?.trim() || undefined,
    email: verified.email || fallbackEmail?.trim() || undefined,
  };
}
