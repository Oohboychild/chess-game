class ChessBoard {
  constructor(containerEl) {
    this.container = containerEl;
    this.board = createInitialBoard();
    this.selected = null;
    this.onTurnChange = null;
    this.onPromotionNeeded = null;
    this.turn = 'w';
    this.legalMoves = [];
    this.history = new MoveHistory();
    this.lastMove = null; // NEW: Tracks the last move for En Passant
    this.halfMoveClock = 0; // NEW: Tracks moves for 50-move rule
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
          // If it's an en passant target, it's an empty square but we treat it as a capture
          const isEnPassant = this.lastMove && this.lastMove.isEnPassant && piece === null;
          if (piece || isEnPassant) sq.classList.add('capture');
          else sq.classList.add('highlight');
        }

        sq.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
        sq.addEventListener('drop', (e) => { e.preventDefault(); this.handleClick(row, col); });

        const piece = this.board[row][col];
        if (piece) {
          const span = document.createElement('span');
          span.className = 'piece';
          span.textContent = piece.symbol;
          span.draggable = true; 

          span.addEventListener('dragstart', (e) => {
            if (piece.color !== this.turn) { e.preventDefault(); return; }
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
      if (this.isGameOver(this.turn)) return;
      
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
      // Save history before changing state
      const notation = this.getNotation(moving, fr, fc, row, col);
      this.history.saveState(this.board, this.turn, notation);

      // Check for En Passant capture
      const isEnPassantCapture = moving.type === 'P' && 
                                 Math.abs(col - fc) === 1 && 
                                 this.board[row][col] === null;

      // Reset Half-Move Clock (50 move rule) if pawn moves or piece is captured
      if (moving.type === 'P' || clicked || isEnPassantCapture) {
        this.halfMoveClock = 0;
      } else {
        this.halfMoveClock++;
      }

      // Save last move data for En Passant
      const wasTwoSquarePawnPush = moving.type === 'P' && Math.abs(row - fr) === 2;
      this.lastMove = {
        fromRow: fr, fromCol: fc, toRow: row, toCol: col,
        color: moving.color,
        isTwoSquarePawnPush: wasTwoSquarePawnPush
      };

      const isCastling = moving.type === 'K' && Math.abs(col - fc) === 2;
      
      // Execute Main Move
      this.board[row][col] = moving;
      this.board[fr][fc] = null;
      moving.hasMoved = true;

      // Handle En Passant physical capture
      if (isEnPassantCapture) {
        // The captured pawn is on the same row as the moving pawn, but the col of the moving pawn
        this.board[fr][col] = null;
      }

      if (isCastling) {
        if (col > fc) { 
          const rook = this.board[row][7];
          this.board[row][5] = rook;
          this.board[row][7] = null;
          rook.hasMoved = true;
        } else { 
          const rook = this.board[row][0];
          this.board[row][3] = rook;
          this.board[row][0] = null;
          rook.hasMoved = true;
        }
      } else if (moving.type === 'R') {
        moving.hasMoved = true;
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

  undo() {
    const previousState = this.history.undo();
    if (previousState) {
      this.board = previousState.board.map(row => 
        row.map(p => p ? new Piece(p.type, p.color) : null)
      );
      this.turn = previousState.turn;
      this.selected = null;
      this.legalMoves = [];
      this.lastMove = null; // Reset last move on undo
      this.halfMoveClock = 0; // Reset 50-move clock on undo
      
      this.render();
      if (this.onTurnChange) this.onTurnChange(this.turn);
    }
  }

  getNotation(piece, fr, fc, tr, tc) {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    if (piece.type === 'K' && Math.abs(tc - fc) === 2) return tc > fc ? 'O-O' : 'O-O-O';
    
    const dest = files[tc] + ranks[tr];
    const target = this.board[tr][tc];
    // En Passant is a capture but the target square is empty
    const isEnPassant = piece.type === 'P' && Math.abs(tc - fc) === 1 && !target;
    const isCapture = target !== null || isEnPassant;

    if (piece.type === 'P') return isCapture ? `${files[fc]}x${dest}` : dest;
    return `${piece.type}${isCapture ? 'x' : ''}${dest}`;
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
    if (piece.type === 'K') {
      moves = moves.concat(this.getCastlingMoves(row, col, piece.color));
    }
    return moves;
  }

  getCastlingMoves(row, col, color) {
    const moves = [];
    const king = this.board[row][col];
    if (king.hasMoved || this.isKingInCheck(color)) return moves;

    const rookRight = this.board[row][7];
    if (rookRight && rookRight.type === 'R' && !rookRight.hasMoved) {
      const pathClear = !this.board[row][5] && !this.board[row][6];
      const safe = !this.squareAttacked(row, 5, color) && !this.squareAttacked(row, 6, color);
      if (pathClear && safe) moves.push({ row, col: 6 });
    }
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
          if (this.isPseudoLegal(p, r, c, row, col)) return true;
        }
      }
    }
    return false;
  }

  isKingInCheck(color) {
    let kr = -1, kc = -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.type === 'K' && p.color === color) { kr = r; kc = c; }
      }
    }
    if (kr === -1) return false;
    return this.squareAttacked(kr, kc, color);
  }

  simulateMoveAndCheck(fr, fc, tr, tc, color) {
    const moving = this.board[fr][fc];
    const captured = this.board[tr][tc];
    this.board[tr][tc] = moving;
    this.board[fr][fc] = null;
    const inCheck = this.isKingInCheck(color);
    this.board[fr][fc] = moving;
    this.board[tr][tc] = captured;
    return !inCheck;
  }

  isGameOver(color) {
    // 50-move rule (100 half-moves)
    if (this.halfMoveClock >= 100) return true;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (piece && piece.color === color && this.getLegalMoves(r, c).length > 0) return false; 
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
        
        // Normal moves
        if (dc === 0 && dr === dir && !target) return true;
        if (dc === 0 && dr === 2 * dir && fromRow === startRow && !target && !this.board[fromRow + dir][fromCol]) return true;
        
        // Diagonal captures
        if (Math.abs(dc) === 1 && dr === dir && target && target.color !== piece.color) return true;

        // EN PASSANT
        if (Math.abs(dc) === 1 && dr === dir && !target) {
          if (this.lastMove && this.lastMove.isTwoSquarePawnPush) {
            const opponentPawn = this.board[this.lastMove.toRow][this.lastMove.toCol];
            if (opponentPawn && opponentPawn.type === 'P' && opponentPawn.color !== piece.color) {
              // Check if the target square is directly behind the opponent pawn
              if (this.lastMove.toCol === toCol && this.lastMove.toRow === fromRow) {
                return true;
              }
            }
          }
        }
        return false;
      }
      case 'R': return (dr === 0 || dc === 0) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'B': return Math.abs(dr) === Math.abs(dc) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'Q': return (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'N': return (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);
      case 'K': return Math.max(Math.abs(dr), Math.abs(dc)) === 1;
      default: return false;
    }
  }

  isPathClear(fromRow, fromCol, toRow, toCol) {
    const dr = Math.sign(toRow - fromRow);
    const dc = Math.sign(toCol - fromCol);
    let r = fromRow + dr;
    let c = fromCol + dc;
    while (r !== toRow || c !== toCol) {
      if (this.board[r][c]) return false;
      r += dr; c += dc;
    }
    return true;
  }
}