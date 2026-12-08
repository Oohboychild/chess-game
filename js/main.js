document.addEventListener('DOMContentLoaded', () => {
  const boardEl = document.getElementById('board');
  const turnEl = document.getElementById('turn-indicator');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset-btn');

  function startGame() {
    const game = new ChessBoard(boardEl);
    
    // When turn changes, update UI and check for Check/Checkmate
    game.onTurnChange = (turn) => {
      turnEl.textContent = turn === 'w' ? "White's turn" : "Black's turn";
      
      const inCheck = game.isKingInCheck(turn);
      const noMovesLeft = game.isGameOver(turn);

      if (noMovesLeft) {
        turnEl.textContent = "Game Over";
        if (inCheck) {
          const winner = turn === 'w' ? 'Black' : 'White';
          statusEl.textContent = `CHECKMATE! ${winner} wins!`;
          statusEl.style.color = "#ff4d4d"; // Red
        } else {
          statusEl.textContent = "STALEMATE! It's a draw.";
          statusEl.style.color = "#f6f669"; // Yellow
        }
      } else if (inCheck) {
        statusEl.textContent = "CHECK!";
        statusEl.style.color = "#f6f669"; // Yellow
      } else {
        statusEl.textContent = "";
      }
    };

    turnEl.textContent = "White's turn";
    statusEl.textContent = '';
    statusEl.style.color = ''; // Reset color
    game.render();
    return game;
  }

  let game = startGame();

  resetBtn.addEventListener('click', () => {
    game = startGame();
  });
});