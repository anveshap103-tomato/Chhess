import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, NativeEventEmitter, NativeModules } from 'react-native';
import { bestMoveFailure, DIFFICULTY_SETTINGS, parseBestMove } from '../utils/uciProtocol';

let runningStockfishModule = null;

export function useStockfishEngine({ enabled, difficulty }) {
  const [status, setStatus] = useState(enabled ? 'starting' : 'idle');
  const [error, setError] = useState('');
  const statusRef = useRef(status);
  const phaseRef = useRef('idle');
  const pendingRef = useRef(null);
  const initTimeoutRef = useRef(null);
  const initDeadlineRef = useRef(0);
  const initRemainingRef = useRef(15000);
  const foregroundRef = useRef(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const startRef = useRef(() => {});
  const optionsRef = useRef(DIFFICULTY_SETTINGS[difficulty] ?? DIFFICULTY_SETTINGS.medium);
  const mountedRef = useRef(true);

  const setEngineStatus = useCallback((nextStatus) => {
    statusRef.current = nextStatus;
    if (mountedRef.current) setStatus(nextStatus);
  }, []);

  const sendRef = useRef(() => {});
  const armMoveTimeout = useCallback((pending) => {
    pending.deadline = Date.now() + pending.remaining;
    pending.timeout = setTimeout(() => {
      if (pendingRef.current !== pending) return;
      pendingRef.current = null;
      sendRef.current('stop');
      setEngineStatus('error');
      const message = 'The computer took too long to respond. Try again.';
      if (mountedRef.current) setError(message);
      pending.reject(new Error(message));
    }, pending.remaining);
  }, [setEngineStatus]);

  const handleError = useCallback((message) => {
    const errorMessage = String(message || 'The chess engine reported an error.');
    clearTimeout(initTimeoutRef.current);
    initTimeoutRef.current = null;
    phaseRef.current = 'idle';
    if (__DEV__) console.error(`[Stockfish] ${errorMessage}`);
    setEngineStatus('error');
    if (mountedRef.current) setError(errorMessage);
    const pending = pendingRef.current;
    if (pending) {
      pendingRef.current = null;
      clearTimeout(pending.timeout);
      pending.reject(new Error(errorMessage));
    }
  }, [setEngineStatus]);

  const armInitTimeout = useCallback((message) => {
    clearTimeout(initTimeoutRef.current);
    initDeadlineRef.current = Date.now() + initRemainingRef.current;
    initTimeoutRef.current = setTimeout(() => handleError(message), initRemainingRef.current);
  }, [handleError]);

  const handleOutput = useCallback((output) => {
    const line = String(output).trim();
    if (!line) return;
    if (__DEV__) console.log(`[Stockfish] ← ${line}`);

    if (line === 'uciok' && phaseRef.current === 'uci') {
      clearTimeout(initTimeoutRef.current);
      initTimeoutRef.current = null;
      initRemainingRef.current = 15000;
      const { elo } = optionsRef.current;
      sendRef.current('setoption name UCI_LimitStrength value true');
      sendRef.current(`setoption name UCI_Elo value ${elo}`);
      sendRef.current('ucinewgame');
      sendRef.current('isready');
      phaseRef.current = 'ready';
      armInitTimeout('The chess engine did not become ready in time. Try again.');
      return;
    }

    if (line === 'readyok' && phaseRef.current === 'ready') {
      clearTimeout(initTimeoutRef.current);
      initTimeoutRef.current = null;
      initRemainingRef.current = 15000;
      phaseRef.current = 'idle';
      setEngineStatus('ready');
      if (__DEV__) console.log('[Stockfish] Initialization completed');
      return;
    }

    if (line.startsWith('bestmove')) {
      const pending = pendingRef.current;
      if (!pending) return;
      pendingRef.current = null;
      clearTimeout(pending.timeout);
      const move = parseBestMove(line);
      if (move) pending.resolve(move);
      else pending.reject(new Error(bestMoveFailure(line)));
    }
  }, [armInitTimeout, setEngineStatus]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      foregroundRef.current = active;
      if (!active) {
        if (initTimeoutRef.current !== null) {
          initRemainingRef.current = Math.max(0, initDeadlineRef.current - Date.now());
          clearTimeout(initTimeoutRef.current);
          initTimeoutRef.current = null;
        }
        const pending = pendingRef.current;
        if (pending?.timeout != null) {
          pending.remaining = Math.max(0, pending.deadline - Date.now());
          clearTimeout(pending.timeout);
          pending.timeout = null;
        }
        return;
      }

      if (phaseRef.current !== 'idle' && !initTimeoutRef.current) {
        armInitTimeout('The chess engine did not become ready in time. Try again.');
      }
      const pending = pendingRef.current;
      if (pending && pending.timeout == null) armMoveTimeout(pending);
    });
    return () => subscription.remove();
  }, [armInitTimeout, armMoveTimeout]);

  useEffect(() => {
    mountedRef.current = true;
    if (!enabled) {
      setEngineStatus('idle');
      return undefined;
    }

    const module = NativeModules.ReactNativeStockfish;
    if (!module) {
      handleError('Stockfish needs the installed Android development build. Expo Go does not include the engine.');
      return undefined;
    }
    const emitter = new NativeEventEmitter(module);
    const outputSubscription = emitter.addListener('stockfish-output', handleOutput);
    const errorSubscription = emitter.addListener('stockfish-error', handleError);
    const send = (command) => {
      if (__DEV__) console.log(`[Stockfish] → ${command}`);
      module.sendCommandToStockfish(command);
    };
    const start = () => {
      phaseRef.current = 'uci';
      setEngineStatus('starting');
      setError('');
      initRemainingRef.current = 15000;
      if (__DEV__) console.log('[Stockfish] Initialization started');
      send('uci');
      if (foregroundRef.current) armInitTimeout('The chess engine did not initialize in time. Try again.');
    };
    sendRef.current = send;
    startRef.current = start;
    try {
      if (runningStockfishModule !== module) {
        module.stockfishLoop();
        runningStockfishModule = module;
      }
      start();
      return () => {
        clearTimeout(initTimeoutRef.current);
        initTimeoutRef.current = null;
        outputSubscription.remove();
        errorSubscription.remove();
        mountedRef.current = false;
        phaseRef.current = 'idle';
        const pending = pendingRef.current;
        if (pending) {
          pendingRef.current = null;
          clearTimeout(pending.timeout);
          pending.reject(new Error('The game was closed.'));
          module.sendCommandToStockfish('stop');
        }
      };
    } catch (error) {
      handleError(`The chess engine could not start: ${error?.message || 'native startup failed'}. Rebuild the Android app and try again.`);
      outputSubscription.remove();
      errorSubscription.remove();
      return undefined;
    }
  }, [armInitTimeout, enabled, handleError, handleOutput, setEngineStatus]);

  const requestBestMove = useCallback((fen) => {
    if (statusRef.current !== 'ready') return Promise.reject(new Error('The chess engine is not ready yet.'));
    if (pendingRef.current) return Promise.reject(new Error('The computer is already thinking.'));
    if (typeof fen !== 'string' || !fen.trim()) return Promise.reject(new Error('A valid chess position is required.'));

    const { moveTime } = optionsRef.current;
    return new Promise((resolve, reject) => {
      const pending = { resolve, reject, timeout: null, remaining: 30000, deadline: 0 };
      pendingRef.current = pending;
      if (foregroundRef.current) armMoveTimeout(pending);
      try {
        if (__DEV__) console.log(`[Stockfish] Position: ${fen}`);
        sendRef.current(`position fen ${fen}`);
        sendRef.current(`go movetime ${moveTime}`);
      } catch (error) {
        clearTimeout(pending.timeout);
        pendingRef.current = null;
        reject(new Error(`The computer could not calculate a move: ${error?.message || 'native command failed'}.`));
      }
    });
  }, [armMoveTimeout]);

  const startNewGame = useCallback(() => {
    if (statusRef.current !== 'ready') return;
    sendRef.current('ucinewgame');
    sendRef.current('isready');
  }, []);

  const retryInitialization = useCallback(() => startRef.current(), []);
  const clearError = useCallback(() => setError(''), []);
  return { status, error, requestBestMove, retryInitialization, startNewGame, clearError };
}
