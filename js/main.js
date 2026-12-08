document.addEventListener('DOMContentLoaded', () => {
  const boardEl = document.getElementById('board');
  const turnEl = document.getElementById('turn-indicator');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset-btn');

  function startGame() {
    const game = new ChessBoard(boardEl);
    game.onTurnChange = (turn) => {
      turnEl.textContent = turn === 'w' ? "White's turn" : "Black's turn";
    };
    turnEl.textContent = "White's turn";
    statusEl.textContent = '';
    game.render();
    return game;
  }

  let game = startGame();

  resetBtn.addEventListener('click', () => {
    game = startGame();
  });
});