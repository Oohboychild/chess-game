class MoveHistory {
  constructor() {
    this.history = [];
    this.moves = [];
  }

  saveState(boardArray, turn, notation) {
    // Save as plain objects to avoid memory reference bugs
    const boardCopy = boardArray.map(row => 
      row.map(piece => {
        if (!piece) return null;
        return {
          type: piece.type,
          color: piece.color,
          hasMoved: piece.hasMoved
        };
      })
    );
    
    this.history.push({
      board: boardCopy,
      turn: turn
    });
    this.moves.push(notation);
  }

  undo() {
    if (this.history.length === 0) return null;
    this.moves.pop();
    return this.history.pop();
  }

  getNotationList() {
    return this.moves;
  }
}