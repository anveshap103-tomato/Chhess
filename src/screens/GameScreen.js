import { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CapturedPieces from '../components/CapturedPieces';
import ChessBoard from '../components/ChessBoard';
import GameControls from '../components/GameControls';
import GameResult from '../components/GameResult';
import GameStatus from '../components/GameStatus';
import MoveHistory from '../components/MoveHistory';
import PlayerInfo from '../components/PlayerInfo';
import { createChessGame, getCapturedPieces, getGameState, getLegalMoves, makeMove, restartGame, undoMove } from '../services/chessService';

const promotionOptions = [
  { piece: 'q', name: 'Queen', symbol: '♕' },
  { piece: 'r', name: 'Rook', symbol: '♖' },
  { piece: 'b', name: 'Bishop', symbol: '♗' },
  { piece: 'n', name: 'Knight', symbol: '♘' },
];

export default function GameScreen({ navigation, route }) {
  const mode = route.params?.mode === 'computer' ? 'computer' : 'local';
  const [game] = useState(() => createChessGame());
  const [state, setState] = useState(() => getGameState(game));
  const history = useMemo(() => state.history, [state.history]);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [promotion, setPromotion] = useState(null);
  const [notice, setNotice] = useState('');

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

  const handleSquarePress = useCallback((square) => {
    if (state.isGameOver || promotion) return;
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
    if (piece?.color === game.turn()) {
      setSelectedSquare(square);
      setLegalMoves(getLegalMoves(game, square));
      return;
    }

    clearSelection();
  }, [clearSelection, completeMove, game, legalMoves, promotion, selectedSquare, state.isGameOver]);

  const handleUndo = useCallback(() => {
    if (!game.history().length) return;
    undoMove(game);
    setState(getGameState(game));
    setNotice('');
    clearSelection();
  }, [clearSelection, game]);

  const handleRestart = useCallback(() => {
    setState(restartGame(game));
    setNotice('');
    clearSelection();
  }, [clearSelection, game]);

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

  const returnHome = useCallback(() => {
    if (history.length > 0 && !state.isGameOver) {
      Alert.alert('Leave this game?', 'Your current game will be abandoned.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Return home', style: 'destructive', onPress: () => navigation.goBack() },
      ]);
      return;
    }
    navigation.goBack();
  }, [history.length, navigation, state.isGameOver]);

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

        <GameStatus state={state} mode={mode} lastMove={state.lastMove} />
        <PlayerInfo active={state.turn === 'w' && !state.isGameOver} color="w" name="Player 1" />
        <CapturedPieces color="w" pieces={capturedWhitePieces} />
        <View style={styles.boardSpace}>
          <ChessBoard
            board={state.board}
            checkedKingSquare={state.checkedKingSquare}
            disabled={state.isGameOver || promotion !== null}
            lastMove={state.lastMove}
            legalMoves={legalMoves}
            onSquarePress={handleSquarePress}
            orientation={state.turn === 'b' ? 'black' : 'white'}
            selectedSquare={selectedSquare}
          />
        </View>

        <CapturedPieces color="b" pieces={capturedBlackPieces} />
        <PlayerInfo active={state.turn === 'b' && !state.isGameOver} color="b" name="Player 2" />
        {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : null}
        {mode === 'computer' && (
          <Text style={styles.modeNote}>Computer play is not included yet. Both sides are controlled locally in this phase.</Text>
        )}

        <GameControls
          canUndo={history.length > 0}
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
  modeNote: { width: '100%', maxWidth: 520, color: '#7c847e', fontSize: 10, lineHeight: 15 },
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
