"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { watchAdminAccess } from '@/lib/admin/access.mjs';
const Context = createContext({ ready: false, superadmin: false, permissions: [] });
export function AdminAccessProvider({ children }) {
  const [access, setAccess] = useState({ ready: false, superadmin: false, permissions: [] });
  useEffect(() => watchAdminAccess(supabase, setAccess), []);
  return <Context.Provider value={access}>{children}</Context.Provider>;
}
export const useAdminAccess = () => useContext(Context);
