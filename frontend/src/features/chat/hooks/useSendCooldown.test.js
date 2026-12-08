import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSendCooldown } from './useSendCooldown.js';

describe('useSendCooldown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('activates cooldown and clears it after the duration', () => {
    const { result } = renderHook(() => useSendCooldown(2000));

    expect(result.current.isCoolingDown).toBe(false);
    expect(result.current.remainingSec).toBe(0);

    act(() => {
      result.current.triggerCooldown();
    });

    expect(result.current.isCoolingDown).toBe(true);
    expect(result.current.remainingSec).toBe(2);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.isCoolingDown).toBe(true);
    expect(result.current.remainingSec).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(result.current.isCoolingDown).toBe(false);
    expect(result.current.remainingSec).toBe(0);
  });
});
