document.addEventListener('DOMContentLoaded', () => {
  const boardEl = document.getElementById('board');
  const turnEl = document.getElementById('turn-indicator');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset-btn');
  const undoBtn = document.getElementById('undo-btn');
  const flipBtn = document.getElementById('flip-btn');
  const aiBtn = document.getElementById('ai-btn');
  const historyList = document.getElementById('move-history');
  
  const modal = document.getElementById('promotion-modal');
  const promotionBtns = document.querySelectorAll('.promotion-choices button');

  let game;
  let isAIActive = true;
  window.isAITurn = false; // Global flag so board.js knows to block clicks

  function startGame() {
    game = new ChessBoard(boardEl);
    
    game.onPromotionNeeded = (color, callback) => {
      modal.classList.remove('hidden');
      promotionBtns.forEach(btn => {
        const sym = PIECE_SYMBOLS[color + btn.dataset.piece];
        btn.textContent = sym;
      });
      promotionBtns.forEach(btn => {
        btn.onclick = () => {
          modal.classList.add('hidden');
          callback(btn.dataset.piece);
        };
      });
    };

    game.onTurnChange = (turn) => {
      turnEl.textContent = turn === 'w' ? "White's turn" : "Black's turn";
      updateHistoryUI(game);
      
      const inCheck = game.isKingInCheck(turn);
      const noMovesLeft = game.isGameOver(turn);
      const gameEnded = noMovesLeft;

      if (noMovesLeft) {
        turnEl.textContent = "Game Over";
        if (inCheck) {
          const winner = turn === 'w' ? 'Black' : 'White';
          statusEl.textContent = `CHECKMATE! ${winner} wins!`;
          statusEl.style.color = "#ff4d4d"; 
        } else if (game.halfMoveClock >= 100) {
          statusEl.textContent = "DRAW! 50-move rule.";
          statusEl.style.color = "#f6f669"; 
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

      // AI Turn Logic
      window.isAITurn = isAIActive && turn === 'b' && !gameEnded;
      if (window.isAITurn) {
        setTimeout(() => {
          const bestMove = ChessAI.getBestMove(game, 2);
          if (bestMove) {
            game.makeMove(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
          }
        }, 300); // 300ms delay feels natural
      }
    };

    turnEl.textContent = "White's turn";
    statusEl.textContent = '';
    statusEl.style.color = ''; 
    historyList.innerHTML = '';
    game.render();
  }

  function updateHistoryUI(game) {
    const moves = game.history.getNotationList();
    historyList.innerHTML = '';
    for (let i = 0; i < moves.length; i += 2) {
      const li = document.createElement('li');
      const moveNum = (i / 2) + 1;
      const whiteMove = moves[i];
      const blackMove = moves[i + 1] || '';
      li.innerHTML = `<strong>${moveNum}.</strong> ${whiteMove} ${blackMove}`;
      historyList.appendChild(li);
    }
    historyList.scrollTop = historyList.scrollHeight;
  }

  startGame();

  resetBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    startGame();
  });

  undoBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    game.undo();
    updateHistoryUI(game);
  });

  flipBtn.addEventListener('click', () => {
    game.flipped = !game.flipped;
    game.render();
  });

  aiBtn.addEventListener('click', () => {
    isAIActive = !isAIActive;
    aiBtn.textContent = isAIActive ? "Play vs AI" : "Play vs Human";
    aiBtn.classList.toggle('active', isAIActive);
    
    // If toggled on while it's Black's turn, start AI move
    if (isAIActive && game.turn === 'b' && !game.isGameOver('b')) {
      window.isAITurn = true;
      setTimeout(() => {
        const bestMove = ChessAI.getBestMove(game, 2);
        if (bestMove) {
          game.makeMove(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
        }
      }, 300);
    } else {
      window.isAITurn = false;
    }
  });
});