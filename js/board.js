class ChessBoard {
  constructor(containerEl) {
    this.container = containerEl;
    this.board = createInitialBoard();
    this.selected = null; // { row, col }
    this.onTurnChange = null;
    this.turn = 'w';
    this.legalMoves = []; // Array of {row, col} for the selected piece
  }

  render() {
    this.container.innerHTML = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = document.createElement('div');
        const isLight = (row + col) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.row = row;
        sq.dataset.col = col;

        // Highlight selected square
        if (this.selected && this.selected.row === row && this.selected.col === col) {
          sq.classList.add('selected');
        }

        // Highlight legal moves
        const isLegalTarget = this.legalMoves.some(m => m.row === row && m.col === col);
        if (isLegalTarget) {
          const piece = this.board[row][col];
          if (piece) {
            sq.classList.add('capture'); // Red ring for taking a piece
          } else {
            sq.classList.add('highlight'); // Dot for empty square
          }
        }

        const piece = this.board[row][col];
        if (piece) {
          const span = document.createElement('span');
          span.className = 'piece';
          span.textContent = piece.symbol;
          sq.appendChild(span);
        }

        sq.addEventListener('click', () => this.handleClick(row, col));
        this.container.appendChild(sq);
      }
    }
  }

  handleClick(row, col) {
    const clicked = this.board[row][col];

    // 1. If no piece is selected, try to select one
    if (!this.selected) {
      if (clicked && clicked.color === this.turn) {
        this.selected = { row, col };
        this.legalMoves = this.getLegalMoves(row, col);
        this.render();
      }
      return;
    }

    // 2. If a piece is already selected, try to move it
    const { row: fr, col: fc } = this.selected;
    const moving = this.board[fr][fc];
    const isLegal = this.legalMoves.some(m => m.row === row && m.col === col);

    if (moving && isLegal) {
      // Execute move
      this.board[row][col] = moving;
      this.board[fr][fc] = null;
      
      // Swap turns
      this.turn = this.turn === 'w' ? 'b' : 'w';
      
      // Reset selection
      this.selected = null;
      this.legalMoves = [];
      
      this.render();
      if (this.onTurnChange) this.onTurnChange(this.turn);
      return;
    }

    // 3. If clicking another own piece, switch selection. Otherwise, deselect.
    if (clicked && clicked.color === this.turn) {
      this.selected = { row, col };
      this.legalMoves = this.getLegalMoves(row, col);
    } else {
      this.selected = null;
      this.legalMoves = [];
    }
    this.render();
  }

  // Returns an array of legal moves for a piece at [row][col]
  getLegalMoves(row, col) {
    const piece = this.board[row][col];
    if (!piece) return [];

    const moves = [];
    // Loop through every square on the board
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.isPseudoLegal(piece, row, col, r, c)) {
          // Before adding, simulate the move to ensure it doesn't leave the King in check
          if (this.simulateMoveAndCheck(row, col, r, c, piece.color)) {
            moves.push({ row: r, col: c });
          }
        }
      }
    }
    return moves;
  }

  // Checks if the King of the given color is in check
  isKingInCheck(color) {
    // Find the king
    let kingRow = -1, kingCol = -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.type === 'K' && p.color === color) {
          kingRow = r;
          kingCol = c;
        }
      }
    }
    if (kingRow === -1) return false; // No king found

    // Check if any enemy piece can attack the king
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color !== color) {
          if (this.isPseudoLegal(p, r, c, kingRow, kingCol)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  // Simulates a move, checks if own king is in check, then undoes the move
  simulateMoveAndCheck(fromRow, fromCol, toRow, toCol, color) {
    const movingPiece = this.board[fromRow][fromCol];
    const capturedPiece = this.board[toRow][toCol];

    // Make move
    this.board[toRow][toCol] = movingPiece;
    this.board[fromRow][fromCol] = null;

    // Check state
    const inCheck = this.isKingInCheck(color);

    // Undo move
    this.board[fromRow][fromCol] = movingPiece;
    this.board[toRow][toCol] = capturedPiece;

    return !inCheck;
  }

  // Returns true if the player has no legal moves left
  isGameOver(color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (piece && piece.color === color) {
          if (this.getLegalMoves(r, c).length > 0) {
            return false; 
          }
        }
      }
    }
    return true; 
  }

  // Checks movement rules, ignoring check
  isPseudoLegal(piece, fromRow, fromCol, toRow, toCol) {
    if (fromRow === toRow && fromCol === toCol) return false; 
    
    const target = this.board[toRow][toCol];
    if (target && target.color === piece.color) return false;

    const dr = toRow - fromRow;
    const dc = toCol - fromCol;

    switch (piece.type) {
      case 'P': {
        const dir = piece.color === 'w' ? -1 : 1;
        const startRow = piece.color === 'w' ? 6 : 1;
        if (dc === 0 && dr === dir && !target) return true;
        if (dc === 0 && dr === 2 * dir && fromRow === startRow && !target && !this.board[fromRow + dir][fromCol]) return true;
        if (Math.abs(dc) === 1 && dr === dir && target && target.color !== piece.color) return true;
        return false;
      }
      case 'R':
        return (dr === 0 || dc === 0) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'B':
        return Math.abs(dr) === Math.abs(dc) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'Q':
        return (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'N':
        return (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);
      case 'K':
        return Math.max(Math.abs(dr), Math.abs(dc)) === 1;
      default:
        return false;
    }
  }

  isPathClear(fromRow, fromCol, toRow, toCol) {
    const dr = Math.sign(toRow - fromRow);
    const dc = Math.sign(toCol - fromCol);
    let r = fromRow + dr;
    let c = fromCol + dc;
    while (r !== toRow || c !== toCol) {
      if (this.board[r][c]) return false;
      r += dr;
      c += dc;
    }
    return true;
  }
}