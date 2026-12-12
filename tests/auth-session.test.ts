import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('@/auth', () => ({
  auth: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}));

import { auth } from '@/auth';
import { getCurrentUser, requireApiAuth } from '@/lib/auth/session';

const mockedAuth = auth as unknown as Mock;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('API authentication', () => {
  it('rejects requests without a session', async () => {
    mockedAuth.mockResolvedValue(null);

    await expect(requireApiAuth()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      statusCode: 401,
    });
  });

  it('rejects sessions without a user id', async () => {
    mockedAuth.mockResolvedValue({ user: { email: 'user@example.com' } });

    expect(await getCurrentUser()).toBeNull();
    await expect(requireApiAuth()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      statusCode: 401,
    });
  });

  it('returns the session user id for authenticated requests', async () => {
    mockedAuth.mockResolvedValue({
      user: {
        id: 'aaaaaaaaaaaaaaaaaaaaaaaa',
        name: 'Test User',
        email: 'user@example.com',
      },
    });

    const user = await requireApiAuth();

    expect(user).toEqual({
      id: 'aaaaaaaaaaaaaaaaaaaaaaaa',
      name: 'Test User',
      email: 'user@example.com',
    });
  });
});
