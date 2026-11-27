import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const pieceGlyphs: Record<`${'w' | 'b'}${PieceSymbol}`, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};
const promotionPieces: { type: PieceSymbol; label: string }[] = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [game] = useState(() => new Chess());
  const [, setPosition] = useState(game.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - 36, 440);
  const squareSize = boardSize / 8;

  const board = game.board();

  const makeMove = (from: Square, to: Square, promotionPiece: PieceSymbol = 'q') => {
    try {
      const move = game.move({ from, to, promotion: promotionPiece });
      setLastMove(move);
      setPosition(game.fen());
      setSelected(null);
      setLegalTargets([]);
      setPromotion(null);
      setStatusMessage(game.isCheckmate() ? `${game.turn() === 'w' ? 'Black' : 'White'} wins by checkmate` : game.isDraw() ? 'Game drawn' : game.isCheck() ? `${game.turn() === 'w' ? 'White' : 'Black'} is in check` : '');
    } catch {
      setStatusMessage('That move is not legal. Choose a highlighted square.');
    }
  };

  const onSquarePress = (square: Square) => {
    setStatusMessage('');
    const currentPiece = game.get(square);

    if (selected && legalTargets.includes(square)) {
      const isPromotion = game.moves({ square: selected, verbose: true }).some((move) => move.to === square && move.isPromotion());
      if (isPromotion) {
        setPromotion({ from: selected, to: square });
      } else {
        makeMove(selected, square);
      }
      return;
    }

    if (currentPiece?.color === game.turn()) {
      setSelected(square);
      setLegalTargets(game.moves({ square, verbose: true }).map((move) => move.to));
      return;
    }

    setSelected(null);
    setLegalTargets([]);
  };

  const resetGame = () => {
    game.reset();
    setPosition(game.fen());
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
    setPromotion(null);
    setStatusMessage('');
  };

  const sideToMove = game.turn() === 'w' ? 'White' : 'Black';
  const gameStatus = game.isCheckmate() ? 'Game over' : game.isDraw() ? 'Game drawn' : `${sideToMove} to move`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="button" style={styles.backButton}>
              <Text style={styles.backArrow}>←</Text>
              <Text style={styles.backLabel}>Home</Text>
            </Pressable>
          </Link>
          <View style={styles.previewBadge}><Text style={styles.previewBadgeText}>LOCAL PREVIEW</Text></View>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>PRACTICE BOARD · {String(id ?? 'preview').toUpperCase()}</Text>
          <Text style={styles.title}>Your move.</Text>
          <Text style={styles.description}>A private board to explore the touch controls.</Text>
        </View>

        <View style={styles.playerRow}>
          <View style={styles.playerAvatar}><Text style={styles.avatarPiece}>♟</Text></View>
          <View style={styles.playerCopy}>
            <Text style={styles.playerName}>Black pieces</Text>
            <Text style={styles.playerCaption}>Opponent side</Text>
          </View>
          <View style={styles.turnPill}><Text style={styles.turnText}>{gameStatus}</Text></View>
        </View>

        <View style={[styles.boardFrame, { width: boardSize, height: boardSize }]}>
          {board.map((rank, rowIndex) => (
            <View key={`rank-${rowIndex}`} style={[styles.rank, { height: squareSize }]}>
              {rank.map((piece, colIndex) => {
                const square = `${files[colIndex]}${8 - rowIndex}` as Square;
                const isLight = (rowIndex + colIndex) % 2 === 1;
                const isSelected = selected === square;
                const isTarget = legalTargets.includes(square);
                const isLastMoveSquare = lastMove?.from === square || lastMove?.to === square;
                const label = `${square}${piece ? `, ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}${isTarget ? ', legal move' : ''}`;

                return (
                  <Pressable
                    accessibilityLabel={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={square}
                    onPress={() => onSquarePress(square)}
                    style={[
                      styles.square,
                      { width: squareSize, height: squareSize },
                      isLight ? styles.lightSquare : styles.darkSquare,
                      isLastMoveSquare && styles.lastMoveSquare,
                      isSelected && styles.selectedSquare,
                    ]}
                  >
                    {piece && (
                      <Text style={[styles.piece, { fontSize: squareSize * 0.7 }, piece.color === 'w' ? styles.whitePiece : styles.blackPiece]}>
                        {pieceGlyphs[`${piece.color}${piece.type}`]}
                      </Text>
                    )}
                    {isTarget && !piece && <View style={styles.moveDot} />}
                    {isTarget && piece && <View style={styles.captureRing} />}
                    {colIndex === 0 && <Text style={[styles.coordinate, isLight ? styles.lightCoordinate : styles.darkCoordinate]}>{8 - rowIndex}</Text>}
                    {rowIndex === 7 && <Text style={[styles.fileCoordinate, isLight ? styles.lightCoordinate : styles.darkCoordinate]}>{files[colIndex]}</Text>}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.playerRowBottom}>
          <View style={styles.playerAvatarLight}><Text style={styles.avatarPieceLight}>♙</Text></View>
          <View style={styles.playerCopy}>
            <Text style={styles.playerName}>White pieces</Text>
            <Text style={styles.playerCaption}>{gameStatus}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={resetGame} style={styles.resetButton}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        <View style={styles.infoPanel}>
          <View style={styles.infoTop}>
            <Text style={styles.infoTitle}>{game.isCheckmate() || game.isDraw() ? 'Position complete' : 'Touch a piece to begin'}</Text>
            <Text style={styles.moveCount}>{game.history().length} PLY</Text>
          </View>
          <Text style={styles.infoBody}>{statusMessage || 'Tap one of your pieces, then tap a highlighted square to move.'}</Text>
          {lastMove && <Text style={styles.lastMove}>Last move  <Text style={styles.lastMoveSan}>{lastMove.san}</Text></Text>}
        </View>

        <Text style={styles.disclaimer}>Preview only · Moves stay on this device and are not sent to a game server.</Text>
      </ScrollView>

      <Modal animationType="fade" transparent visible={promotion !== null} onRequestClose={() => setPromotion(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.promotionCard}>
            <Text style={styles.promotionEyebrow}>PAWN PROMOTION</Text>
            <Text style={styles.promotionTitle}>Choose a piece</Text>
            <View style={styles.promotionChoices}>
              {promotionPieces.map(({ type, label }) => (
                <Pressable
                  accessibilityLabel={`Promote to ${label}`}
                  accessibilityRole="button"
                  key={type}
                  onPress={() => promotion && makeMove(promotion.from, promotion.to, type)}
                  style={({ pressed }) => [styles.promotionChoice, pressed && styles.pressedChoice]}
                >
                  <Text style={styles.promotionGlyph}>{pieceGlyphs[`${game.get(promotion?.from ?? 'a1')?.color ?? 'w'}${type}`]}</Text>
                  <Text style={styles.promotionChoiceLabel}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setPromotion(null)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f4ef' },
  page: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 5, paddingBottom: 28 },
  header: { width: '100%', maxWidth: 440, minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  backArrow: { color: '#245a43', fontSize: 21, marginRight: 8 },
  backLabel: { color: '#59645c', fontSize: 13, fontWeight: '600' },
  previewBadge: { backgroundColor: '#e4ece5', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 },
  previewBadgeText: { color: '#245a43', fontSize: 8, fontWeight: '800', letterSpacing: 1.2 },
  titleBlock: { width: '100%', maxWidth: 440, marginTop: 16, marginBottom: 17 },
  eyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#1d2922', fontSize: 29, lineHeight: 35, fontWeight: '700', letterSpacing: -0.8, marginTop: 5 },
  description: { color: '#7c847e', fontSize: 12, marginTop: 3 },
  playerRow: { width: '100%', maxWidth: 440, flexDirection: 'row', alignItems: 'center', marginBottom: 9, gap: 10 },
  playerRowBottom: { width: '100%', maxWidth: 440, flexDirection: 'row', alignItems: 'center', marginTop: 9, gap: 10 },
  playerAvatar: { width: 33, height: 33, borderRadius: 12, backgroundColor: '#e6e1d7', alignItems: 'center', justifyContent: 'center' },
  playerAvatarLight: { width: 33, height: 33, borderRadius: 12, backgroundColor: '#e1ebe2', alignItems: 'center', justifyContent: 'center' },
  avatarPiece: { color: '#343934', fontSize: 20 },
  avatarPieceLight: { color: '#245a43', fontSize: 20 },
  playerCopy: { flex: 1 },
  playerName: { color: '#29342d', fontSize: 11, fontWeight: '700' },
  playerCaption: { color: '#909790', fontSize: 9, marginTop: 2 },
  turnPill: { backgroundColor: '#ecebe5', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 },
  turnText: { color: '#59645c', fontSize: 9, fontWeight: '700' },
  boardFrame: { overflow: 'hidden', borderRadius: 5, borderWidth: 2, borderColor: '#34473b', backgroundColor: '#34473b' },
  rank: { flexDirection: 'row' },
  square: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  lightSquare: { backgroundColor: '#f0e6d0' },
  darkSquare: { backgroundColor: '#789276' },
  lastMoveSquare: { backgroundColor: '#b8bd72' },
  selectedSquare: { backgroundColor: '#d3d878' },
  piece: { textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false },
  whitePiece: { color: '#fffdf7', textShadowColor: '#39443c', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  blackPiece: { color: '#27332b', textShadowColor: '#eff0e9', textShadowOffset: { width: 0, height: 0.5 }, textShadowRadius: 1 },
  moveDot: { position: 'absolute', width: '25%', aspectRatio: 1, borderRadius: 100, backgroundColor: 'rgba(32, 58, 42, 0.36)' },
  captureRing: { ...StyleSheet.absoluteFill, borderWidth: 4, borderColor: 'rgba(32, 58, 42, 0.36)', borderRadius: 100 },
  coordinate: { position: 'absolute', top: 2, left: 3, fontSize: 8, fontWeight: '800' },
  fileCoordinate: { position: 'absolute', bottom: 1, right: 3, fontSize: 8, fontWeight: '800' },
  lightCoordinate: { color: '#789276' },
  darkCoordinate: { color: '#f0e6d0' },
  resetButton: { minHeight: 36, paddingHorizontal: 12, borderRadius: 11, backgroundColor: '#e7e9e2', alignItems: 'center', justifyContent: 'center' },
  resetText: { color: '#47614f', fontSize: 10, fontWeight: '700' },
  infoPanel: { width: '100%', maxWidth: 440, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e4dd', borderRadius: 17, padding: 14, marginTop: 18 },
  infoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  infoTitle: { color: '#27332b', fontSize: 12, fontWeight: '700' },
  moveCount: { color: '#8d958e', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  infoBody: { color: '#818a82', fontSize: 10, lineHeight: 15, marginTop: 5 },
  lastMove: { color: '#8a928b', fontSize: 9, marginTop: 8 },
  lastMoveSan: { color: '#245a43', fontWeight: '800' },
  disclaimer: { color: '#9a9e98', fontSize: 9, lineHeight: 13, textAlign: 'center', marginTop: 12, maxWidth: 320 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 25, 19, 0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  promotionCard: { width: '100%', maxWidth: 360, backgroundColor: '#f8f7f2', borderRadius: 24, padding: 22, alignItems: 'center' },
  promotionEyebrow: { color: '#718076', fontSize: 8, fontWeight: '800', letterSpacing: 1.5 },
  promotionTitle: { color: '#1d2922', fontSize: 20, fontWeight: '700', marginTop: 8 },
  promotionChoices: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 20 },
  promotionChoice: { flex: 1, minHeight: 85, borderRadius: 14, backgroundColor: '#e7ece5', alignItems: 'center', justifyContent: 'center' },
  pressedChoice: { opacity: 0.7 },
  promotionGlyph: { color: '#245a43', fontSize: 29 },
  promotionChoiceLabel: { color: '#54655a', fontSize: 8, fontWeight: '700', marginTop: 4 },
  cancelButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 16, marginTop: 8 },
  cancelText: { color: '#7c847e', fontSize: 12, fontWeight: '600' },
});
