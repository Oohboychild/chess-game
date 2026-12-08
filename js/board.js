class ChessBoard {
  constructor(containerEl) {
    this.container = containerEl;
    this.board = createInitialBoard();
    this.selected = null;
    this.onTurnChange = null;
    this.onPromotionNeeded = null;
    this.turn = 'w';
    this.legalMoves = [];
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

        if (this.selected && this.selected.row === row && this.selected.col === col) {
          sq.classList.add('selected');
        }

        const isLegalTarget = this.legalMoves.some(m => m.row === row && m.col === col);
        if (isLegalTarget) {
          const piece = this.board[row][col];
          if (piece) {
            sq.classList.add('capture');
          } else {
            sq.classList.add('highlight');
          }
        }

        sq.addEventListener('dragover', (e) => {
          e.preventDefault(); 
          e.dataTransfer.dropEffect = 'move';
        });
        
        sq.addEventListener('drop', (e) => {
          e.preventDefault();
          this.handleClick(row, col);
        });

        const piece = this.board[row][col];
        if (piece) {
          const span = document.createElement('span');
          span.className = 'piece';
          span.textContent = piece.symbol;
          span.draggable = true; 

          span.addEventListener('dragstart', (e) => {
            if (piece.color !== this.turn) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.setData('text/plain', `${row},${col}`);
            e.dataTransfer.effectAllowed = 'move';
            this.selected = { row, col };
            this.legalMoves = this.getLegalMoves(row, col);
            span.classList.add('dragging');
            this.render();
          });

          sq.appendChild(span);
        }

        sq.addEventListener('click', () => this.handleClick(row, col));
        this.container.appendChild(sq);
      }
    }
  }

  handleClick(row, col) {
    const clicked = this.board[row][col];

    if (!this.selected) {
      if (clicked && clicked.color === this.turn) {
        this.selected = { row, col };
        this.legalMoves = this.getLegalMoves(row, col);
        this.render();
      }
      return;
    }

    const { row: fr, col: fc } = this.selected;
    const moving = this.board[fr][fc];
    const isLegal = this.legalMoves.some(m => m.row === row && m.col === col);

    if (moving && isLegal) {
      // 1. Check for Castling
      const isCastling = moving.type === 'K' && Math.abs(col - fc) === 2;
      
      this.board[row][col] = moving;
      this.board[fr][fc] = null;
      moving.hasMoved = true; // Mark King as moved

      if (isCastling) {
        // Move the Rook automatically
        if (col > fc) { 
          // Kingside castling
          const rook = this.board[row][7];
          this.board[row][5] = rook;
          this.board[row][7] = null;
          rook.hasMoved = true;
        } else { 
          // Queenside castling
          const rook = this.board[row][0];
          this.board[row][3] = rook;
          this.board[row][0] = null;
          rook.hasMoved = true;
        }
      } else {
        // Mark Rook as moved if it's a Rook moving normally
        if (moving.type === 'R') moving.hasMoved = true;
      }

      this.selected = null;
      this.legalMoves = [];

      // Check for Pawn Promotion
      const isPromotion = moving.type === 'P' && (row === 0 || row === 7);
      
      if (isPromotion) {
        this.render();
        if (this.onPromotionNeeded) {
          this.onPromotionNeeded(moving.color, (newType) => {
            this.board[row][col] = new Piece(newType, moving.color);
            this.finishTurn();
          });
        }
        return;
      }

      this.finishTurn();
      return;
    }

    if (clicked && clicked.color === this.turn) {
      this.selected = { row, col };
      this.legalMoves = this.getLegalMoves(row, col);
    } else {
      this.selected = null;
      this.legalMoves = [];
    }
    this.render();
  }

  finishTurn() {
    this.turn = this.turn === 'w' ? 'b' : 'w';
    this.render();
    if (this.onTurnChange) this.onTurnChange(this.turn);
  }

  getLegalMoves(row, col) {
    const piece = this.board[row][col];
    if (!piece) return [];
    
    let moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.isPseudoLegal(piece, row, col, r, c)) {
          if (this.simulateMoveAndCheck(row, col, r, c, piece.color)) {
            moves.push({ row: r, col: c });
          }
        }
      }
    }

    // Add Castling moves
    if (piece.type === 'K') {
      const castlingMoves = this.getCastlingMoves(row, col, piece.color);
      moves = moves.concat(castlingMoves);
    }

    return moves;
  }

  getCastlingMoves(row, col, color) {
    const moves = [];
    const king = this.board[row][col];
    if (king.hasMoved || this.isKingInCheck(color)) return moves;

    // Kingside (right)
    const rookRight = this.board[row][7];
    if (rookRight && rookRight.type === 'R' && !rookRight.hasMoved) {
      const pathClear = !this.board[row][5] && !this.board[row][6];
      const safe = !this.squareAttacked(row, 5, color) && !this.squareAttacked(row, 6, color);
      if (pathClear && safe) moves.push({ row, col: 6 });
    }

    // Queenside (left)
    const rookLeft = this.board[row][0];
    if (rookLeft && rookLeft.type === 'R' && !rookLeft.hasMoved) {
      const pathClear = !this.board[row][1] && !this.board[row][2] && !this.board[row][3];
      const safe = !this.squareAttacked(row, 3, color) && !this.squareAttacked(row, 2, color);
      if (pathClear && safe) moves.push({ row, col: 2 });
    }

    return moves;
  }

  squareAttacked(row, col, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color !== color) {
          if (this.isPseudoLegal(p, r, c, row, col)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  isKingInCheck(color) {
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
    if (kingRow === -1) return false;
    return this.squareAttacked(kingRow, kingCol, color);
  }

  simulateMoveAndCheck(fromRow, fromCol, toRow, toCol, color) {
    const movingPiece = this.board[fromRow][fromCol];
    const capturedPiece = this.board[toRow][toCol];
    this.board[toRow][toCol] = movingPiece;
    this.board[fromRow][fromCol] = null;
    const inCheck = this.isKingInCheck(color);
    this.board[fromRow][fromCol] = movingPiece;
    this.board[toRow][toCol] = capturedPiece;
    return !inCheck;
  }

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