import { getBearerToken, getUser } from '@/lib/server/auth';
import { normalizeBankPayload, normalizeBankSearch } from '@/lib/admin/question-bank.mjs';

const reply = (body, status=200) => Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
export async function POST(request) {
  try {
    const identity = await getUser(getBearerToken(request));
    if (!identity) return reply({message:'Sesi tidak valid.'},401);
    const {data: profile,error} = await identity.supabase.from('profiles').select('account_type,account_status').eq('id',identity.user.id).single();
    if (error || profile?.account_type !== 'ADMIN' || profile.account_status !== 'active') return reply({message:'Hanya akun ADMIN aktif.'},403);
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body) || !['metadata','search','save','archive'].includes(body.action)) return reply({message:'Tindakan tidak valid.'},400);
    for (const key of ['offset','limit']) {
      if (body[key] !== undefined && (!Number.isSafeInteger(body[key]) || body[key] < (key === 'limit' ? 1 : 0) || body[key] > 2147483647)) return reply({message:'Pagination tidak valid.'},400);
    }
    if (body.filters !== undefined && (!body.filters || typeof body.filters !== 'object' || Array.isArray(body.filters))) return reply({message:'Filter tidak valid.'},400);
    const payload = body.action === 'save' ? {...body, payload:normalizeBankPayload(body.payload)} : body.action === 'search' ? normalizeBankSearch(body) : body;
    const {data,error: failure} = await identity.supabase.rpc('admin_question_bank', {p_action:body.action,p_payload:payload});
    if (failure) return reply({message:failure.message},failure.code==='42501'?403:failure.code==='40001'?409:400);
    return reply(data);
  } catch (error) {
    return reply({message:error.message || 'Permintaan gagal.'},400);
  }
}
