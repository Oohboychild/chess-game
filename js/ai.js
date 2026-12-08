class ChessAI {
  static getBestMove(game) {
    const moves = [];
    const board = game.board;

    // 1. Gather all legal moves for the AI (Black)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.color === 'b') {
          const legalMoves = game.getLegalMoves(r, c);
          for (const move of legalMoves) {
            moves.push({ fromRow: r, fromCol: c, toRow: move.row, toCol: move.col });
          }
        }
      }
    }

    if (moves.length === 0) return null;

    let bestMove = null;
    let bestScore = Infinity; 

    // 2. Evaluate every possible move
    for (const move of moves) {
      // Simulate the move on the board
      const movingPiece = board[move.fromRow][move.fromCol];
      const capturedPiece = board[move.toRow][move.toCol];
      board[move.toRow][move.toCol] = movingPiece;
      board[move.fromRow][move.fromCol] = null;

      // Evaluate the board from White's perspective
      // (Because Black wants to minimize White's score)
      const score = this.evaluateBoard(board);

      // Undo the simulation
      board[move.fromRow][move.fromCol] = movingPiece;
      board[move.toRow][move.toCol] = capturedPiece;

      // Black wants the lowest score possible
      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  static evaluateBoard(board) {
    // Standard piece values
    const values = { P: 10, N: 30, B: 30, R: 50, Q: 90, K: 10000 };
    let score = 0;
    
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          const val = values[piece.type];
          // White pieces are positive, Black pieces are negative
          score += (piece.color === 'w' ? val : -val); 
        }
      }
    }
    return score;
  }
}