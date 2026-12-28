import { describe, it, expect, vi } from 'vitest';
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ in: (_: string, ids: string[]) => ({ order: () => ({ range: (start: number, end: number) => read(ids, start, end) }) }) }) }) } }));
import { fetchAdminRelatedRows } from './adminBalances';

describe('admin wallet matching', () => {
  it('keeps reading short capped responses and preserves actual balances', async () => {
    read.mockImplementation(async (ids, offset) => ({ data: ids.slice(offset, offset + 1).map(user_id => ({ user_id, balance: user_id === 'new-user' ? 4600 : 0 })), error: null }));
    const rows = await fetchAdminRelatedRows('wallets', 'user_id, balance', ['old-user', 'new-user']);
    expect(rows).toEqual([{ user_id: 'old-user', balance: 0 }, { user_id: 'new-user', balance: 4600 }]);
  });
  it('surfaces read errors instead of substituting zero', async () => {
    read.mockResolvedValue({ data: null, error: new Error('Wallet read failed') });
    await expect(fetchAdminRelatedRows('wallets', 'user_id, balance', ['user'])).rejects.toThrow('Wallet read failed');
  });
  it('does not request wallets for an empty page', async () => {
    read.mockClear();
    expect(await fetchAdminRelatedRows('wallets', 'user_id, balance', [])).toEqual([]);
    expect(read).not.toHaveBeenCalled();
  });
});