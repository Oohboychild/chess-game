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
    this.lastMove = null;
    this.halfMoveClock = 0;
    this.flipped = false; // NEW: Board rotation state
  }

  render() {
    this.container.innerHTML = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        // Visual layout flips if this.flipped is true
        const visRow = this.flipped ? 7 - row : row;
        const visCol = this.flipped ? 7 - col : col;
        
        const sq = document.createElement('div');
        const isLight = (row + col) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.row = visRow;
        sq.dataset.col = visCol;

        if (this.selected && this.selected.row === row && this.selected.col === col) {
          sq.classList.add('selected');
        }

        const isLegalTarget = this.legalMoves.some(m => m.row === row && m.col === col);
        if (isLegalTarget) {
          const piece = this.board[row][col];
          const isEnPassant = this.lastMove && this.lastMove.isTwoSquarePawnPush && piece === null;
          if (piece || isEnPassant) sq.classList.add('capture');
          else sq.classList.add('highlight');
        }

        sq.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
        sq.addEventListener('drop', (e) => { e.preventDefault(); this.handleClick(visRow, visCol); });

        const piece = this.board[row][col];
        if (piece) {
          const span = document.createElement('span');
          span.className = 'piece';
          span.textContent = piece.symbol;
          span.draggable = true; 

          span.addEventListener('dragstart', (e) => {
            if (piece.color !== this.turn) { e.preventDefault(); return; }
            e.dataTransfer.setData('text/plain', `${visRow},${visCol}`);
            e.dataTransfer.effectAllowed = 'move';
            this.selected = { row, col };
            this.legalMoves = this.getLegalMoves(row, col);
            span.classList.add('dragging');
            this.render();
          });
          sq.appendChild(span);
        }
        sq.addEventListener('click', () => this.handleClick(visRow, visCol));
        this.container.appendChild(sq);
      }
    }
  }

  playSound(type) {
    const sound = document.getElementById(`sound-${type}`);
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {}); // Ignore autoplay errors
    }
  }

  handleClick(row, col) {
    // Ignore clicks if it's AI's turn (this will be handled in main.js, but good failsafe)
    if (window.isAITurn) return;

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
      this.makeMove(fr, fc, row, col);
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

  makeMove(fr, fc, row, col) {
    const moving = this.board[fr][fc];
    const target = this.board[row][col];
    const notation = this.getNotation(moving, fr, fc, row, col);
    this.history.saveState(this.board, this.turn, notation);

    const isEnPassantCapture = moving.type === 'P' && Math.abs(col - fc) === 1 && target === null;
    if (moving.type === 'P' || target || isEnPassantCapture) this.halfMoveClock = 0;
    else this.halfMoveClock++;

    this.lastMove = {
      fromRow: fr, fromCol: fc, toRow: row, toCol: col,
      color: moving.color,
      isTwoSquarePawnPush: moving.type === 'P' && Math.abs(row - fr) === 2
    };

    const isCastling = moving.type === 'K' && Math.abs(col - fc) === 2;
    
    this.board[row][col] = moving;
    this.board[fr][fc] = null;
    moving.hasMoved = true;

    if (isEnPassantCapture) {
      this.board[fr][col] = null;
      this.playSound('capture');
    } else if (isCastling) {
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
      this.playSound('move');
    } else if (moving.type === 'R') {
      moving.hasMoved = true;
      this.playSound(target ? 'capture' : 'move');
    } else {
      this.playSound(target ? 'capture' : 'move');
    }

    this.selected = null;
    this.legalMoves = [];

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
  }

  finishTurn() {
    this.turn = this.turn === 'w' ? 'b' : 'w';
    
    // Play check sound if the next player is in check
    if (this.isKingInCheck(this.turn)) {
      this.playSound('check');
    }

    this.render();
    if (this.onTurnChange) this.onTurnChange(this.turn);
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
      this.lastMove = null;
      this.halfMoveClock = 0;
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
    const isEnPassant = piece.type === 'P' && Math.abs(tc - fc) === 1 && !target;
    const isCapture = target !== null || isEnPassant;
    if (piece.type === 'P') return isCapture ? `${files[fc]}x${dest}` : dest;
    return `${piece.type}${isCapture ? 'x' : ''}${dest}`;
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
        if (dc === 0 && dr === dir && !target) return true;
        if (dc === 0 && dr === 2 * dir && fromRow === startRow && !target && !this.board[fromRow + dir][fromCol]) return true;
        if (Math.abs(dc) === 1 && dr === dir && target && target.color !== piece.color) return true;
        if (Math.abs(dc) === 1 && dr === dir && !target) {
          if (this.lastMove && this.lastMove.isTwoSquarePawnPush) {
            const opponentPawn = this.board[this.lastMove.toRow][this.lastMove.toCol];
            if (opponentPawn && opponentPawn.type === 'P' && opponentPawn.color !== piece.color) {
              if (this.lastMove.toCol === toCol && this.lastMove.toRow === fromRow) return true;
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