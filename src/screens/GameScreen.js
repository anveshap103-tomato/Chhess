import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CapturedPieces from '../components/CapturedPieces';
import ChessBoard from '../components/ChessBoard';
import ComputerThinking from '../components/ComputerThinking';
import GameControls from '../components/GameControls';
import GameResult from '../components/GameResult';
import GameStatus from '../components/GameStatus';
import MoveHistory from '../components/MoveHistory';
import PlayerInfo from '../components/PlayerInfo';
import { useStockfishEngine } from '../services/aiService';
import { clearActiveGame, saveActiveGame, saveCompletedGame } from '../services/storageService';
import { createChessGame, getCapturedPieces, getGameState, getLegalMoves, makeMove, restartGame, restoreChessGame, undoMove } from '../services/chessService';
import { createActiveGameRecord, createCompletedGameRecord } from '../utils/gamePersistence';

function createSessionId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const promotionOptions = [
  { piece: 'q', name: 'Queen', symbol: '♕' },
  { piece: 'r', name: 'Rook', symbol: '♖' },
  { piece: 'b', name: 'Bishop', symbol: '♗' },
  { piece: 'n', name: 'Knight', symbol: '♘' },
];

export default function GameScreen({ navigation, route }) {
  const savedGame = route.params?.savedGame ?? null;
  const mode = savedGame?.mode ?? (route.params?.mode === 'computer' ? 'computer' : 'local');
  const playerColor = (savedGame?.playerColor ?? route.params?.playerColor) === 'black' ? 'black' : 'white';
  const humanColor = playerColor === 'white' ? 'w' : 'b';
  const requestedDifficulty = savedGame?.difficulty ?? route.params?.difficulty;
  const difficulty = ['easy', 'medium', 'hard'].includes(requestedDifficulty) ? requestedDifficulty : 'medium';
  const [game] = useState(() => (savedGame
    ? restoreChessGame(savedGame.moves, savedGame.fen, savedGame.turn)
    : createChessGame()));
  const [sessionId, setSessionId] = useState(() => savedGame?.id ?? createSessionId());
  const [startedAt, setStartedAt] = useState(() => savedGame?.startedAt ?? new Date().toISOString());
  const lastSavedFingerprintRef = useRef(null);
  const pendingWriteRef = useRef(null);
  const screenMountedRef = useRef(true);
  const [state, setState] = useState(() => getGameState(game));
  const history = useMemo(() => state.history, [state.history]);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [promotion, setPromotion] = useState(null);
  const [notice, setNotice] = useState('');
  const [thinking, setThinking] = useState(false);
  const [moveError, setMoveError] = useState('');
  const [persistenceError, setPersistenceError] = useState('');
  const generationRef = useRef(0);
  const requestInFlightRef = useRef(false);
  const queuedFenRef = useRef(null);
  const engine = useStockfishEngine({ enabled: mode === 'computer', difficulty });
  const engineError = engine.status === 'error' ? engine.error : moveError;
  const startEngineNewGame = engine.startNewGame;
  const requestComputerMoveRef = useRef(() => {});
  const requestBestMove = engine.requestBestMove;

  const persistCurrentPosition = useCallback(async () => {
    const options = {
      id: sessionId,
      mode,
      playerColor,
      difficulty,
      startedAt,
    };
    const isComplete = game.isGameOver();
    const record = isComplete
      ? createCompletedGameRecord(game, options)
      : createActiveGameRecord(game, options);
    const fingerprint = `${record.id}:${record.finalFen ?? record.fen}:${record.moves.length}:${isComplete ? 'complete' : 'active'}`;
    if (fingerprint === lastSavedFingerprintRef.current) return;
    if (pendingWriteRef.current?.fingerprint === fingerprint) return pendingWriteRef.current.promise;
    const promise = (async () => {
      try {
        if (isComplete) await saveCompletedGame(record);
        else await saveActiveGame(record);
        lastSavedFingerprintRef.current = fingerprint;
        if (screenMountedRef.current) setPersistenceError('');
      } catch (error) {
        if (screenMountedRef.current) setPersistenceError(error.message || 'This game could not be saved on this device.');
      } finally {
        if (pendingWriteRef.current?.fingerprint === fingerprint) pendingWriteRef.current = null;
      }
    })();
    pendingWriteRef.current = { fingerprint, promise };
    return promise;
  }, [difficulty, game, mode, playerColor, sessionId, startedAt]);

  useEffect(() => {
    screenMountedRef.current = true;
    return () => { screenMountedRef.current = false; };
  }, []);

  useEffect(() => {
    persistCurrentPosition();
  }, [persistCurrentPosition, state.fen]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') persistCurrentPosition();
    });
    return () => subscription.remove();
  }, [persistCurrentPosition]);

  const clearSelection = useCallback(() => {
    setSelectedSquare(null);
    setLegalMoves([]);
    setPromotion(null);
  }, []);

  const completeMove = useCallback((move) => {
    try {
      makeMove(game, move);
      setState(getGameState(game));
      setNotice('');
    } catch {
      setNotice('That move is not legal. Choose a highlighted square.');
    }
    clearSelection();
  }, [clearSelection, game]);

  const runComputerMove = useCallback(async (fen) => {
    if (requestInFlightRef.current) {
      queuedFenRef.current = fen;
      return;
    }
    if (game.isGameOver()) return;

    requestInFlightRef.current = true;
    const requestGeneration = generationRef.current;
    setThinking(true);
    setMoveError('');
    try {
      const move = await requestBestMove(fen);
      if (generationRef.current !== requestGeneration) return;
      makeMove(game, move);
      if (__DEV__) console.log(`[Stockfish] Applied ${move.from}${move.to}${move.promotion ?? ''}`);
      setState(getGameState(game));
      setNotice('');
    } catch (error) {
      if (generationRef.current === requestGeneration) {
        setMoveError(error.message || 'The computer could not make a move. Try again.');
      }
    } finally {
      requestInFlightRef.current = false;
      if (generationRef.current === requestGeneration) setThinking(false);
      const queuedFen = queuedFenRef.current;
      queuedFenRef.current = null;
      if (queuedFen) requestComputerMoveRef.current(queuedFen);
    }
  }, [game, requestBestMove]);
  useEffect(() => {
    requestComputerMoveRef.current = runComputerMove;
  }, [runComputerMove]);

  useEffect(() => () => {
    generationRef.current += 1;
  }, []);

  useEffect(() => {
    if (mode !== 'computer') return;
    if (engine.status === 'ready' && !state.isGameOver && state.turn !== humanColor) {
      const request = setTimeout(() => runComputerMove(state.fen), 0);
      return () => clearTimeout(request);
    }
    return undefined;
  }, [engine.error, engine.status, humanColor, mode, runComputerMove, state.fen, state.isGameOver, state.turn]);

  const handleSquarePress = useCallback((square) => {
    if (state.isGameOver || promotion || thinking || engineError || (mode === 'computer' && game.turn() !== humanColor)) return;
    setNotice('');

    if (selectedSquare) {
      if (selectedSquare === square) {
        clearSelection();
        return;
      }
      const matchingMoves = legalMoves.filter((move) => move.to === square);
      if (matchingMoves.length) {
        const promotionMove = matchingMoves.find((move) => move.promotion);
        if (promotionMove) {
          setPromotion({ from: selectedSquare, to: square, color: promotionMove.color });
        } else {
          completeMove({ from: selectedSquare, to: square });
        }
        return;
      }
    }

    const piece = game.get(square);
    if (piece?.color === game.turn() && (mode !== 'computer' || piece.color === humanColor)) {
      setSelectedSquare(square);
      setLegalMoves(getLegalMoves(game, square));
      return;
    }

    clearSelection();
  }, [clearSelection, completeMove, engineError, game, humanColor, legalMoves, mode, promotion, selectedSquare, state.isGameOver, thinking]);

  const handleUndo = useCallback(() => {
    if (!game.history().length) return;
    generationRef.current += 1;
    const undoCount = mode === 'computer' ? Math.min(2, game.history().length) : 1;
    for (let index = 0; index < undoCount; index += 1) undoMove(game);
    setState(getGameState(game));
    setNotice('');
    setMoveError('');
    clearSelection();
  }, [clearSelection, game, mode]);

  const handleRestart = useCallback(async () => {
    const previousId = sessionId;
    try {
      await clearActiveGame(previousId);
    } catch (error) {
      setPersistenceError(error.message || 'The previous saved position could not be cleared.');
    }
    generationRef.current += 1;
    queuedFenRef.current = null;
    const nextSessionId = createSessionId();
    setSessionId(nextSessionId);
    setStartedAt(new Date().toISOString());
    lastSavedFingerprintRef.current = null;
    setThinking(false);
    setMoveError('');
    if (mode === 'computer') startEngineNewGame();
    setState(restartGame(game));
    setNotice('');
    clearSelection();
  }, [clearSelection, game, mode, sessionId, startEngineNewGame]);

  const confirmRestart = useCallback(() => {
    if (state.isGameOver || history.length === 0) {
      handleRestart();
      return;
    }
    Alert.alert('Restart this game?', 'The current position and move history will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: handleRestart },
    ]);
  }, [handleRestart, history.length, state.isGameOver]);

  const leaveForHome = useCallback(async () => {
    await persistCurrentPosition();
    navigation.popToTop();
  }, [navigation, persistCurrentPosition]);

  const returnHome = useCallback(() => {
    if (history.length > 0 && !state.isGameOver) {
      Alert.alert('Leave this game?', 'Your current game will be abandoned.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Return home', style: 'destructive', onPress: leaveForHome },
      ]);
      return;
    }
    leaveForHome();
  }, [history.length, leaveForHome, state.isGameOver]);

  const capturedWhitePieces = useMemo(() => getCapturedPieces(history, 'w'), [history]);
  const capturedBlackPieces = useMemo(() => getCapturedPieces(history, 'b'), [history]);
  const promotionColor = promotion?.color === 'w' ? 'White' : 'Black';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>OFFLINE CHESS</Text>
          <Text style={styles.title}>Your move.</Text>
        </View>

        <GameStatus state={state} mode={mode} difficulty={difficulty} lastMove={state.lastMove} />
        <PlayerInfo active={state.turn === 'w' && !state.isGameOver} color="w" name={mode === 'computer' ? (humanColor === 'w' ? 'You' : 'Computer') : 'Player 1'} />
        <CapturedPieces color="w" pieces={capturedWhitePieces} />
        <View style={styles.boardSpace}>
          <ChessBoard
            board={state.board}
            checkedKingSquare={state.checkedKingSquare}
            disabled={state.isGameOver || promotion !== null || thinking || Boolean(engineError) || (mode === 'computer' && (engine.status !== 'ready' || state.turn !== humanColor))}
            lastMove={state.lastMove}
            legalMoves={legalMoves}
            onSquarePress={handleSquarePress}
            orientation={mode === 'computer' ? playerColor : (state.turn === 'b' ? 'black' : 'white')}
            selectedSquare={selectedSquare}
          />
        </View>

        <CapturedPieces color="b" pieces={capturedBlackPieces} />
        <PlayerInfo active={state.turn === 'b' && !state.isGameOver} color="b" name={mode === 'computer' ? (humanColor === 'b' ? 'You' : 'Computer') : 'Player 2'} />
        {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : null}
        {persistenceError ? <Text accessibilityRole="alert" style={styles.persistenceWarning}>{persistenceError} Your last successfully saved position is preserved.</Text> : null}
        {mode === 'computer' && <ComputerThinking initializing={engine.status === 'starting'} thinking={thinking} error={engineError} onRetry={() => {
          if (engine.status === 'error') {
            setMoveError('');
            engine.retryInitialization();
          }
          else runComputerMove(state.fen);
        }} />}

        <GameControls
          canUndo={history.length > 0 && !thinking && (mode !== 'computer' || engine.status === 'ready')}
          onBack={returnHome}
          onRestart={confirmRestart}
          onUndo={handleUndo}
        />
        <MoveHistory moves={history} />
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setPromotion(null)}
        transparent
        visible={promotion !== null}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.promotionCard}>
            <Text style={styles.promotionEyebrow}>PAWN PROMOTION</Text>
            <Text style={styles.promotionTitle}>Choose a piece for {promotionColor}</Text>
            <View style={styles.promotionChoices}>
              {promotionOptions.map(({ piece, name, symbol }) => (
                <Pressable
                  accessibilityLabel={`Promote to ${name}`}
                  accessibilityRole="button"
                  key={piece}
                  onPress={() => promotion && completeMove({ from: promotion.from, to: promotion.to, promotion: piece })}
                  style={({ pressed }) => [styles.promotionChoice, pressed && styles.pressed]}
                >
                  <Text style={[styles.promotionGlyph, promotion?.color === 'b' && styles.blackPromotionGlyph]}>{symbol}</Text>
                  <Text style={styles.promotionChoiceLabel}>{name}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setPromotion(null)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <GameResult
        finalMove={state.isGameOver ? state.lastMove : null}
        onHome={returnHome}
        onPlayAgain={handleRestart}
        state={state}
        visible={state.isGameOver}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  content: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 12 },
  heading: { width: '100%', maxWidth: 520, marginBottom: 2 },
  eyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: '#1d2922', fontSize: 27, lineHeight: 33, fontWeight: '700', marginTop: 3 },
  boardSpace: { width: '100%', marginVertical: 2 },
  notice: { width: '100%', maxWidth: 520, color: '#a33d36', fontSize: 11, lineHeight: 16 },
  persistenceWarning: { width: '100%', maxWidth: 520, color: '#9d4038', fontSize: 10, lineHeight: 15 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 25, 19, 0.52)', justifyContent: 'center', alignItems: 'center', padding: 22 },
  promotionCard: { width: '100%', maxWidth: 380, borderRadius: 22, backgroundColor: '#f8f7f2', padding: 20, alignItems: 'center' },
  promotionEyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.6 },
  promotionTitle: { color: '#1d2922', fontSize: 18, fontWeight: '700', marginTop: 8 },
  promotionChoices: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 17 },
  promotionChoice: { flex: 1, minHeight: 79, borderRadius: 13, backgroundColor: '#e7ece5', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  promotionGlyph: { color: '#fffdf7', fontSize: 31, textShadowColor: '#39443c', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  blackPromotionGlyph: { color: '#27332b', textShadowColor: '#eff0e9', textShadowOffset: { width: 0, height: 0.5 }, textShadowRadius: 1 },
  promotionChoiceLabel: { color: '#54655a', fontSize: 8, fontWeight: '700', marginTop: 4 },
  cancelButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 18, marginTop: 6 },
  cancelText: { color: '#7c847e', fontSize: 12, fontWeight: '600' },
});
