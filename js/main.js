document.addEventListener('DOMContentLoaded', () => {
  const boardEl = document.getElementById('board');
  const turnEl = document.getElementById('turn-indicator');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset-btn');
  
  // Modal elements
  const modal = document.getElementById('promotion-modal');
  const promotionBtns = document.querySelectorAll('.promotion-choices button');

  function startGame() {
    const game = new ChessBoard(boardEl);
    
    // Handle the modal popping up
    game.onPromotionNeeded = (color, callback) => {
      modal.classList.remove('hidden');
      
      // Update button colors to match the player
      promotionBtns.forEach(btn => {
        const sym = PIECE_SYMBOLS[color + btn.dataset.piece];
        btn.textContent = sym;
      });

      // Wait for user click
      promotionBtns.forEach(btn => {
        // Remove old listeners to avoid duplicates
        btn.onclick = () => {
          modal.classList.add('hidden');
          callback(btn.dataset.piece); // Pass 'Q', 'R', 'B', or 'N'
        };
      });
    };

    game.onTurnChange = (turn) => {
      turnEl.textContent = turn === 'w' ? "White's turn" : "Black's turn";
      
      const inCheck = game.isKingInCheck(turn);
      const noMovesLeft = game.isGameOver(turn);

      if (noMovesLeft) {
        turnEl.textContent = "Game Over";
        if (inCheck) {
          const winner = turn === 'w' ? 'Black' : 'White';
          statusEl.textContent = `CHECKMATE! ${winner} wins!`;
          statusEl.style.color = "#ff4d4d"; 
        } else {
          statusEl.textContent = "STALEMATE! It's a draw.";
          statusEl.style.color = "#f6f669"; 
        }
      } else if (inCheck) {
        statusEl.textContent = "CHECK!";
        statusEl.style.color = "#f6f669"; 
      } else {
        statusEl.textContent = "";
      }
    };

    turnEl.textContent = "White's turn";
    statusEl.textContent = '';
    statusEl.style.color = ''; 
    game.render();
    return game;
  }

  let game = startGame();

  resetBtn.addEventListener('click', () => {
    modal.classList.add('hidden'); // Ensure modal is closed on reset
    game = startGame();
  });
});