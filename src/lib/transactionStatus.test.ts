import { describe, expect, it } from 'vitest';
import { getEffectiveTransactionStatus } from './transactionStatus';

describe('provider transaction status display', () => {
  it.each([true, 1, 'true', '1', 'SUCCESSFUL'])('shows %s as completed without crashing', (status) => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { status } })).toBe('completed');
  });

  it.each([false, 0, 'false', '0', 'FAILED'])('shows %s as failed without crashing', (status) => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { status } })).toBe('failed');
  });

  it('supports uppercase provider status fields', () => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { Status: true } })).toBe('completed');
  });

  it('does not discard a false status in favor of the alternate field', () => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { status: false, Status: 'success' } })).toBe('failed');
  });

  it('falls back safely when messages or status fields are structured values', () => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { status: { code: 200 } as any, message: { text: 'unknown' } } })).toBe('pending');
  });

  it('retains text-message failure detection', () => {
    expect(getEffectiveTransactionStatus('pending', { api_response: { message: 'Insufficient balance' } })).toBe('failed');
  });

  it('retains database status when there is no provider response', () => {
    expect(getEffectiveTransactionStatus('completed', null)).toBe('completed');
    expect(getEffectiveTransactionStatus('failed', null)).toBe('failed');
    expect(getEffectiveTransactionStatus('pending', null)).toBe('pending');
  });
});