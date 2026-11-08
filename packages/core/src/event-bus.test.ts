import { describe, it, expect, vi } from 'vitest';
import { EventBus } from './event-bus.js';

describe('EventBus', () => {
  it('registers and emits events correctly', () => {
    const bus = new EventBus();
    const mock = vi.fn();

    const unsubscribe = bus.on('test:event', mock);
    bus.emit('test:event', { message: 'hello ln(e)' });

    expect(mock).toHaveBeenCalledTimes(1);
    expect(mock).toHaveBeenCalledWith({ message: 'hello ln(e)' });

    unsubscribe();
    bus.emit('test:event', { message: 'ignored' });
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it('handles multiple listeners cleanly', () => {
    const bus = new EventBus();
    const fn1 = vi.fn();
    const fn2 = vi.fn();

    bus.on('multi', fn1);
    bus.on('multi', fn2);

    bus.emit('multi', 42);
    expect(fn1).toHaveBeenCalledWith(42);
    expect(fn2).toHaveBeenCalledWith(42);
  });
});
