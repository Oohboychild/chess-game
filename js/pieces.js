const PIECE_SYMBOLS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};

class Piece {
  constructor(type, color) {
    this.type = type;
    this.color = color;
    this.hasMoved = false; // NEW: Tracks if the piece has moved
  }

  get symbol() {
    return PIECE_SYMBOLS[this.color + this.type];
  }
}

function createInitialBoard() {
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let c = 0; c < 8; c++) {
    board[0][c] = new Piece(backRank[c], 'b');
    board[1][c] = new Piece('P', 'b');
  }

  for (let c = 0; c < 8; c++) {
    board[6][c] = new Piece('P', 'w');
    board[7][c] = new Piece(backRank[c], 'w');
  }

  return board;
}