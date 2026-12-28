import { supabase } from '@/integrations/supabase/client';

// Fetch only the related rows needed by the visible users/wallets.
// Continue on short pages: a server cap can be lower than the requested range.
export async function fetchAdminRelatedRows(table: 'wallets' | 'profiles' | 'user_roles', columns: string, userIds: string[]) {
  const rows: any[] = [];
  for (let start = 0; start < userIds.length; start += 50) {
    const ids = userIds.slice(start, start + 50);
    let offset = 0;
    while (true) {
      const { data, error } = await supabase.from(table).select(columns)
        .in('user_id', ids).order('id').range(offset, offset + 49);
      if (error) throw error;
      if (!data?.length) break;
      rows.push(...data);
      offset += data.length;
    }
  }
  return rows;
}