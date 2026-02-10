import { useCallback, useEffect, useRef } from 'react';
import type { PanelStore } from '../stores/panel-store.ts';
import type { StoreApi } from 'zustand';

export function usePlayback(store: StoreApi<PanelStore> | null) {
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const accumulatorRef = useRef<number>(0);

  const tick = useCallback(
    (timestamp: number) => {
      if (!store) return;
      const state = store.getState();
      if (state.status !== 'running') return;

      if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
      }

      const delta = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      const stepInterval = 1000 / state.speed;
      accumulatorRef.current += delta;

      // Batch steps at high speeds
      const maxStepsPerFrame = Math.min(Math.ceil(state.speed / 30), 50);
      let stepsThisFrame = 0;

      while (accumulatorRef.current >= stepInterval && stepsThisFrame < maxStepsPerFrame) {
        const advanced = state.advanceStep();
        if (!advanced) return;
        accumulatorRef.current -= stepInterval;
        stepsThisFrame++;
        // Re-read state after advance
        const newState = store.getState();
        if (newState.status !== 'running') return;
      }

      // Cap accumulator to prevent spiral
      if (accumulatorRef.current > stepInterval * 3) {
        accumulatorRef.current = stepInterval;
      }

      rafRef.current = requestAnimationFrame(tick);
    },
    [store],
  );

  const play = useCallback(() => {
    if (!store) return;
    const state = store.getState();
    if (state.totalSteps === 0) return;
    if (state.status === 'finished') {
      store.getState().reset();
    }
    store.getState().setStatus('running');
    lastTimeRef.current = 0;
    accumulatorRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [store, tick]);

  const pause = useCallback(() => {
    if (!store) return;
    store.getState().setStatus('paused');
    cancelAnimationFrame(rafRef.current);
  }, [store]);

  const stepForward = useCallback(() => {
    if (!store) return;
    const state = store.getState();
    if (state.status === 'running') return;
    if (state.status === 'finished') {
      store.getState().reset();
    }
    store.getState().setStatus('paused');
    store.getState().advanceStep();
  }, [store]);

  const stepBackward = useCallback(() => {
    if (!store) return;
    const state = store.getState();
    if (state.status === 'running') return;
    store.getState().setStatus('paused');
    store.getState().stepBack();
  }, [store]);

  const reset = useCallback(() => {
    if (!store) return;
    cancelAnimationFrame(rafRef.current);
    store.getState().reset();
  }, [store]);

  const setSpeed = useCallback(
    (speed: number) => {
      if (!store) return;
      store.getState().setSpeed(speed);
    },
    [store],
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Auto-start rAF loop when status changes to running
  useEffect(() => {
    if (!store) return;
    const unsub = store.subscribe((state, prevState) => {
      if (state.status === 'running' && prevState.status !== 'running') {
        lastTimeRef.current = 0;
        accumulatorRef.current = 0;
        rafRef.current = requestAnimationFrame(tick);
      }
      if (state.status !== 'running' && prevState.status === 'running') {
        cancelAnimationFrame(rafRef.current);
      }
    });
    return unsub;
  }, [store, tick]);

  return { play, pause, stepForward, stepBackward, reset, setSpeed };
}
