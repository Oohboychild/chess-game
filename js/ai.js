class ChessAI {
  static getBestMove(game, depth = 2) {
    const moves = [];
    const board = game.board;

    // Generate all legal moves for the AI (playing as Black)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.color === game.turn) {
          const legalMoves = game.getLegalMoves(r, c);
          for (const move of legalMoves) {
            moves.push({ fromRow: r, fromCol: c, toRow: move.row, toCol: move.col });
          }
        }
      }
    }

    let bestMove = null;
    let bestScore = Infinity; // AI plays Black, wants to minimize score

    for (const move of moves) {
      const score = this.minimax(game, move, depth - 1, -Infinity, Infinity, true);
      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  static minimax(game, move, depth, alpha, beta, isMaximizing) {
    // Simulate move
    const movingPiece = game.board[move.fromRow][move.fromCol];
    const capturedPiece = game.board[move.toRow][move.toCol];
    
    game.board[move.toRow][move.toCol] = movingPiece;
    game.board[move.fromRow][move.fromCol] = null;

    // Check for terminal states
    if (depth === 0) {
      const score = this.evaluateBoard(game.board);
      // Undo move
      game.board[move.fromRow][move.fromCol] = movingPiece;
      game.board[move.toRow][move.toCol] = capturedPiece;
      return score;
    }

    // Alternate turns for minimax logic (fake turn switch)
    const originalTurn = game.turn;
    game.turn = game.turn === 'w' ? 'b' : 'w';
    
    // Check if the next player is in checkmate
    const isCheckmate = game.isGameOver(game.turn);
    if (isCheckmate) {
      const isInCheck = game.isKingInCheck(game.turn);
      const score = isInCheck ? (game.turn === 'w' ? -1000 : 1000) : 0;
      game.turn = originalTurn;
      game.board[move.fromRow][move.fromCol] = movingPiece;
      game.board[move.toRow][move.toCol] = capturedPiece;
      return score;
    }

    // Generate next moves
    const nextMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = game.board[r][c];
        if (piece && piece.color === game.turn) {
          const legal = game.getLegalMoves(r, c);
          for (const m of legal) {
            nextMoves.push({ fromRow: r, fromCol: c, toRow: m.row, toCol: m.col });
          }
        }
      }
    }

    let bestScore = isMaximizing ? -Infinity : Infinity;

    for (const nextMove of nextMoves) {
      const score = this.minimax(game, nextMove, depth - 1, alpha, beta, !isMaximizing);
      if (isMaximizing) {
        bestScore = Math.max(bestScore, score);
        alpha = Math.max(alpha, score);
      } else {
        bestScore = Math.min(bestScore, score);
        beta = Math.min(beta, score);
      }
      if (beta <= alpha) break;
    }

    // Undo everything
    game.turn = originalTurn;
    game.board[move.fromRow][move.fromCol] = movingPiece;
    game.board[move.toRow][move.toCol] = capturedPiece;

    return bestScore;
  }

  static evaluateBoard(board) {
    // Simple material evaluation
    const values = { P: 10, N: 30, B: 30, R: 50, Q: 90, K: 10000 };
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          const val = values[piece.type];
          score += (piece.color === 'b' ? val : -val); // AI is Black
        }
      }
    }
    return score;
  }
}