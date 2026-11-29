const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function getBoardSquare(row, column, orientation = 'white') {
  const boardRow = orientation === 'black' ? 7 - row : row;
  const boardColumn = orientation === 'black' ? 7 - column : column;
  return {
    square: `${files[boardColumn]}${8 - boardRow}`,
    boardRow,
    boardColumn,
  };
}
