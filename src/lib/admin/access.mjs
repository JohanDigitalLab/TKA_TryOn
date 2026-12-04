import { hasSuperAdminRole } from '../dashboard/global-role.mjs';

export const ADMIN_PERMISSIONS = ['bank_soal.view', 'bank_soal.import'];
export async function loadAdminAccess(client, userId) {
  if (!userId) return { ready: true, superadmin: false, permissions: [] };
  const [role, profile, school, ...permissions] = await Promise.allSettled([
    hasSuperAdminRole(client, userId),
    client.from('profiles').select('id,account_status,is_verified').eq('id', userId).maybeSingle(),
    client.rpc('school_portal_context'),
    ...ADMIN_PERMISSIONS.map(code => client.rpc('admin_has_permission', { p_permission_code: code })),
  ]);
  const p = profile.status === 'fulfilled' && !profile.value.error ? profile.value.data : null;
  const active = p?.id === userId && String(p.account_status).trim().toLowerCase() === 'active';
  return {
    ready: true, userId,
    superadmin: active && p.is_verified === true && role.status === 'fulfilled' && role.value === true,
    permissions: active ? [
      ...ADMIN_PERMISSIONS.filter((_, i) => permissions[i].status === 'fulfilled' && !permissions[i].value.error && permissions[i].value.data === true),
      ...(school.status === 'fulfilled' && !school.value.error && school.value.data?.can_review_applications === true ? ['school_onboarding.review'] : []),
    ] : [],
  };
}

// Generation invalidation covers auth refresh, account change and unmount.
export function watchAdminAccess(client, publish) {
  let generation = 0, disposed = false;
  async function refresh(session) {
    const ticket = ++generation;
    publish({ ready: false, superadmin: false, permissions: [] });
    try {
      const access = await loadAdminAccess(client, session?.user?.id);
      if (!disposed && ticket === generation) publish(access);
    } catch {
      if (!disposed && ticket === generation) publish({ ready: true, superadmin: false, permissions: [], error: true });
    }
  }
  const subscription = client.auth.onAuthStateChange((_event, session) => { void refresh(session); }).data.subscription;
  const initial = generation;
  void client.auth.getSession().then(({ data, error }) => {
    if (!disposed && generation === initial) void refresh(error ? null : data?.session);
  }).catch(() => { if (!disposed && generation === initial) void refresh(null); });
  return () => { disposed = true; generation++; subscription.unsubscribe(); };
}

export function latestRequest() {
  let generation = 0;
  return { begin: () => ++generation, valid: ticket => ticket === generation, invalidate: () => { generation++; } };
}
