import { useCallback, useEffect, useRef, useState } from 'react';
import { NativeEventEmitter, NativeModules } from 'react-native';
import { DIFFICULTY_SETTINGS, parseBestMove } from '../utils/uciProtocol';

export function useStockfishEngine({ enabled, difficulty }) {
  const [status, setStatus] = useState(enabled ? 'starting' : 'idle');
  const [error, setError] = useState('');
  const statusRef = useRef(status);
  const phaseRef = useRef('idle');
  const pendingRef = useRef(null);
  const initTimeoutRef = useRef(null);
  const startRef = useRef(() => {});
  const optionsRef = useRef(DIFFICULTY_SETTINGS[difficulty] ?? DIFFICULTY_SETTINGS.medium);
  const mountedRef = useRef(true);

  const setEngineStatus = useCallback((nextStatus) => {
    statusRef.current = nextStatus;
    if (mountedRef.current) setStatus(nextStatus);
  }, []);

  const sendRef = useRef(() => {});
  const handleOutput = useCallback((output) => {
    const line = String(output).trim();
    if (!line) return;

    if (line === 'uciok' && phaseRef.current === 'uci') {
      clearTimeout(initTimeoutRef.current);
      const { elo } = optionsRef.current;
      sendRef.current('setoption name UCI_LimitStrength value true');
      sendRef.current(`setoption name UCI_Elo value ${elo}`);
      sendRef.current('isready');
      phaseRef.current = 'ready';
      return;
    }

    if (line === 'readyok' && phaseRef.current === 'ready') {
      clearTimeout(initTimeoutRef.current);
      phaseRef.current = 'idle';
      setEngineStatus('ready');
      return;
    }

    if (line.startsWith('bestmove')) {
      const pending = pendingRef.current;
      if (!pending) return;
      pendingRef.current = null;
      clearTimeout(pending.timeout);
      const move = parseBestMove(line);
      if (move) pending.resolve(move);
      else pending.reject(new Error('The computer could not find a legal move for this position.'));
    }
  }, [setEngineStatus]);

  const handleError = useCallback((message) => {
    const errorMessage = String(message || 'The chess engine reported an error.');
    setEngineStatus('error');
    if (mountedRef.current) setError(errorMessage);
    const pending = pendingRef.current;
    if (pending) {
      pendingRef.current = null;
      clearTimeout(pending.timeout);
      pending.reject(new Error(errorMessage));
    }
  }, [setEngineStatus]);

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
    const send = (command) => module.sendCommandToStockfish(command);
    const start = () => {
      phaseRef.current = 'uci';
      setEngineStatus('starting');
      setError('');
      send('uci');
      clearTimeout(initTimeoutRef.current);
      initTimeoutRef.current = setTimeout(() => handleError('The chess engine did not initialize in time. Try again.'), 15000);
    };
    sendRef.current = send;
    startRef.current = start;
    try {
      module.stockfishLoop();
      const startupTimeout = setTimeout(start, 150);
      return () => {
        clearTimeout(startupTimeout);
        clearTimeout(initTimeoutRef.current);
        outputSubscription.remove();
        errorSubscription.remove();
        mountedRef.current = false;
        phaseRef.current = 'idle';
        const pending = pendingRef.current;
        if (pending) {
          pendingRef.current = null;
          clearTimeout(pending.timeout);
          pending.reject(new Error('The game was closed.'));
        }
        try {
          module.stopStockfish();
        } catch {
          // The engine may have already stopped after a native error.
        }
      };
    } catch {
      handleError('The chess engine could not start. Rebuild the Android app and try again.');
      outputSubscription.remove();
      errorSubscription.remove();
      return undefined;
    }
  }, [enabled, handleError, handleOutput, setEngineStatus]);

  const requestBestMove = useCallback((fen) => {
    if (statusRef.current !== 'ready') return Promise.reject(new Error('The chess engine is not ready yet.'));
    if (pendingRef.current) return Promise.reject(new Error('The computer is already thinking.'));
    if (typeof fen !== 'string' || !fen.trim()) return Promise.reject(new Error('A valid chess position is required.'));

    const { moveTime } = optionsRef.current;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (!pendingRef.current) return;
        pendingRef.current = null;
        sendRef.current('stop');
        setEngineStatus('error');
        if (mountedRef.current) setError('The computer took too long to respond. Try again.');
        reject(new Error('The computer took too long to respond. Try again.'));
      }, 30000);
      pendingRef.current = { resolve, reject, timeout };
      try {
        sendRef.current(`position fen ${fen}`);
        sendRef.current(`go movetime ${moveTime}`);
      } catch {
        clearTimeout(timeout);
        pendingRef.current = null;
        reject(new Error('The computer could not calculate a move.'));
      }
    });
  }, [setEngineStatus]);

  const retryInitialization = useCallback(() => startRef.current(), []);
  const clearError = useCallback(() => setError(''), []);
  return { status, error, requestBestMove, retryInitialization, clearError };
}
