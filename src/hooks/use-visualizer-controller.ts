import { useCallback, useRef, useEffect } from 'react';
import type { StoreApi } from 'zustand';
import type { PanelStore } from '../stores/panel-store.ts';
import { useComparisonStore } from '../stores/comparison-store.ts';

export function useVisualizerController(panelStores: StoreApi<PanelStore>[]) {
  const playbackMode = useComparisonStore((s) => s.playbackMode);
  const setIsRunning = useComparisonStore((s) => s.setIsRunning);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const accumulatorRef = useRef<number>(0);

  const getSpeed = useCallback(() => {
    if (panelStores.length === 0) return 60;
    return panelStores[0].getState().speed;
  }, [panelStores]);

  const tick = useCallback(
    (timestamp: number) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
      const delta = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      const speed = getSpeed();
      const stepInterval = 1000 / speed;
      accumulatorRef.current += delta;

      const maxStepsPerFrame = Math.min(Math.ceil(speed / 30), 50);
      let stepsThisFrame = 0;

      while (accumulatorRef.current >= stepInterval && stepsThisFrame < maxStepsPerFrame) {
        let allFinished = true;
        for (const store of panelStores) {
          const state = store.getState();
          if (state.status === 'running') {
            const advanced = state.advanceStep();
            if (advanced) allFinished = false;
          }
        }
        accumulatorRef.current -= stepInterval;
        stepsThisFrame++;
        if (allFinished) {
          setIsRunning(false);
          return;
        }
      }

      if (accumulatorRef.current > stepInterval * 3) {
        accumulatorRef.current = stepInterval;
      }

      rafRef.current = requestAnimationFrame(tick);
    },
    [panelStores, getSpeed, setIsRunning],
  );

  const playAll = useCallback(() => {
    if (playbackMode !== 'sync') return;
    for (const store of panelStores) {
      const state = store.getState();
      if (state.totalSteps === 0) continue;
      if (state.status === 'finished') state.reset();
      state.setStatus('running');
    }
    setIsRunning(true);
    lastTimeRef.current = 0;
    accumulatorRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [panelStores, playbackMode, tick, setIsRunning]);

  const pauseAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    for (const store of panelStores) {
      if (store.getState().status === 'running') {
        store.getState().setStatus('paused');
      }
    }
    setIsRunning(false);
  }, [panelStores, setIsRunning]);

  const stepAll = useCallback(() => {
    for (const store of panelStores) {
      const state = store.getState();
      if (state.status === 'running') return;
      if (state.status === 'finished') state.reset();
      state.setStatus('paused');
      state.advanceStep();
    }
  }, [panelStores]);

  const resetAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    for (const store of panelStores) {
      store.getState().reset();
    }
    setIsRunning(false);
  }, [panelStores, setIsRunning]);

  const setSpeedAll = useCallback(
    (speed: number) => {
      for (const store of panelStores) {
        store.getState().setSpeed(speed);
      }
    },
    [panelStores],
  );

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return { playAll, pauseAll, stepAll, resetAll, setSpeedAll };
}
