import { createClient } from 'npm:@supabase/supabase-js@2';

const demoAccounts = {
  admin: { email: 'admin@eduspace.test', role: 'admin' },
  'instructor-1': { email: 'pengajar1@eduspace.test', role: 'instructor' },
  'instructor-2': { email: 'pengajar2@eduspace.test', role: 'instructor' },
  'instructor-3': { email: 'pengajar3@eduspace.test', role: 'instructor' },
  'participant-1': { email: 'peserta1@eduspace.test', role: 'participant' },
  'participant-2': { email: 'peserta2@eduspace.test', role: 'participant' },
  'participant-3': { email: 'peserta3@eduspace.test', role: 'participant' },
  'participant-4': { email: 'peserta4@eduspace.test', role: 'participant' },
  'participant-5': { email: 'peserta5@eduspace.test', role: 'participant' },
  'participant-6': { email: 'peserta6@eduspace.test', role: 'participant' },
} as const;

const jsonResponse = (
  status: number,
  body: Record<string, unknown>,
  origin: string | null,
  originAllowed: boolean,
) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json',
    'Vary': 'Origin',
    ...(originAllowed && origin ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    } : {}),
  },
});

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  const allowedOrigins = (Deno.env.get('DEMO_LOGIN_ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const originAllowed = Boolean(origin && allowedOrigins.includes(origin));

  if (request.method === 'OPTIONS') {
    return originAllowed
      ? jsonResponse(200, {}, origin, true)
      : jsonResponse(403, { error: 'Origin tidak diizinkan untuk login demo.' }, origin, false);
  }
  if (!originAllowed) {
    return jsonResponse(403, { error: 'Origin tidak diizinkan untuk login demo.' }, origin, false);
  }
  if (request.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' }, origin, true);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { error: 'Konfigurasi server login demo belum lengkap.' }, origin, true);
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonResponse(400, { error: 'Request body harus berupa JSON yang valid.' }, origin, true);
  }
  if (typeof input !== 'object' || input === null || !('accountId' in input)
    || typeof input.accountId !== 'string'
    || !Object.prototype.hasOwnProperty.call(demoAccounts, input.accountId)) {
    return jsonResponse(400, { error: 'Akun demo tidak valid.' }, origin, true);
  }

  const account = demoAccounts[input.accountId as keyof typeof demoAccounts];
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: matchingUsers, error: lookupError } = await adminClient
    .rpc('lookup_demo_login_account', { p_demo_account_id: input.accountId });
  if (lookupError) return jsonResponse(500, { error: 'Akun demo gagal diverifikasi.' }, origin, true);
  const accountUser = matchingUsers?.[0] ?? null;
  if (!accountUser) {
    return jsonResponse(404, { error: 'Akun demo belum dibuat. Jalankan seed akun demo terlebih dahulu.' }, origin, true);
  }

  if (accountUser.email?.toLowerCase() !== account.email
    || !accountUser.is_active
    || accountUser.role !== account.role) {
    return jsonResponse(403, { error: 'Akun demo tidak aktif atau rolenya tidak sesuai.' }, origin, true);
  }

  const { data: link, error: linkError } = await adminClient.auth.admin.generateLink({
    type: 'magiclink',
    email: account.email,
  });
  if (linkError) return jsonResponse(500, { error: 'Tautan masuk demo gagal dibuat.' }, origin, true);

  return jsonResponse(200, { tokenHash: link.properties.hashed_token }, origin, true);
});
