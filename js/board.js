class ChessBoard {
  constructor(containerEl) {
    this.container = containerEl;
    this.board = createInitialBoard();
    this.selected = null;
    this.onTurnChange = null;
    this.turn = 'w';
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

        if (this.selected &&
            this.selected.row === row &&
            this.selected.col === col) {
          sq.classList.add('selected');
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

    if (!this.selected) {
      if (clicked && clicked.color === this.turn) {
        this.selected = { row, col };
        this.render();
      }
      return;
    }

    const { row: fr, col: fc } = this.selected;
    const moving = this.board[fr][fc];

    if (moving && this.isLegalMove(fr, fc, row, col)) {
      this.board[row][col] = moving;
      this.board[fr][fc] = null;
      this.turn = this.turn === 'w' ? 'b' : 'w';
      this.selected = null;
      this.render();
      if (this.onTurnChange) this.onTurnChange(this.turn);
      return;
    }

    this.selected = (clicked && clicked.color === this.turn)
      ? { row, col }
      : null;
    this.render();
  }

  isLegalMove(fromRow, fromCol, toRow, toCol) {
    const piece = this.board[fromRow][fromCol];
    if (!piece) return false;
    const target = this.board[toRow][toCol];
    if (target && target.color === piece.color) return false;

    const dr = toRow - fromRow;
    const dc = toCol - fromCol;

    switch (piece.type) {
      case 'P': {
        const dir = piece.color === 'w' ? -1 : 1;
        const startRow = piece.color === 'w' ? 6 : 1;
        if (dc === 0 && dr === dir && !target) return true;
        if (dc === 0 && dr === 2 * dir && fromRow === startRow
            && !target && !this.board[fromRow + dir][fromCol]) return true;
        if (Math.abs(dc) === 1 && dr === dir && target
            && target.color !== piece.color) return true;
        return false;
      }
      case 'R':
        return (dr === 0 || dc === 0) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'B':
        return Math.abs(dr) === Math.abs(dc) && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'Q':
        return (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))
          && this.isPathClear(fromRow, fromCol, toRow, toCol);
      case 'N':
        return (Math.abs(dr) === 2 && Math.abs(dc) === 1) ||
               (Math.abs(dr) === 1 && Math.abs(dc) === 2);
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