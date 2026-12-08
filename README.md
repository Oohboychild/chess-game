# ♟️ Browser Chess Game

A fully functional, browser-based chess game built from scratch using **HTML5, CSS3, and Vanilla JavaScript**. Designed with a modular architecture, the game delivers a complete chess experience without relying on external frameworks or libraries.

Play against another player or challenge the built-in AI opponent while enjoying an interactive, responsive interface.

## ✨ Features

### ♟️ Complete Chess Engine
- Full chess movement and gameplay rules.
- Legal move validation.
- Check, checkmate, and stalemate detection.
- Kingside and queenside castling.
- En passant captures.
- Pawn promotion with piece selection.
- Prevention of moves that leave your king in check.

### 🤖 AI Opponent
- Play against a built-in computer opponent.
- Minimax-based decision-making algorithm.
- Material-based position evaluation.
- Strategic move selection based on available game states.

### 🎮 Interactive Gameplay
- Intuitive drag-and-drop piece movement.
- Move highlighting for better gameplay visibility.
- Real-time board updates.
- Complete move history.
- Algebraic chess notation.
- Undo functionality with accurate game-state restoration.
- Board flipping to switch playing perspectives.

### 🔊 Audio & Visual Experience
- Sound effects for moves and captures.
- Audio feedback when a king is in check.
- Smooth interface animations.
- Responsive chessboard layout.
- Optimized experience for desktop and mobile devices.

## 🚀 Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/chess-game.git
```

### 2. Navigate to the Project Directory

```bash
cd chess-game
```

### 3. Run the Game

Open `index.html` in a modern web browser.

Alternatively, use the **Live Server** extension in Visual Studio Code for a local development environment.

No package installation, build process, or framework setup is required.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic structure and game interface |
| CSS3 | Styling, animations, and responsive layouts |
| Vanilla JavaScript | Chess engine, game logic, and AI |
| CSS Grid | Chessboard layout |
| Flexbox | Interface and sidebar positioning |
| HTML Audio | Gameplay sound effects |

**Development Philosophy:** No frameworks, no external libraries, and no unnecessary dependencies. Just native web technologies.

## 📂 Project Structure

```text
chess-game/
│
├── index.html
│
├── css/
│   └── style.css
│
└── js/
    ├── pieces.js
    ├── history.js
    ├── ai.js
    ├── board.js
    └── main.js
```

### Module Responsibilities

| File | Responsibility |
|---|---|
| `index.html` | Main application entry point and UI structure |
| `css/style.css` | Styling, animations, and responsive design |
| `js/pieces.js` | Chess piece definitions and initial board setup |
| `js/history.js` | Move history and undo state management |
| `js/ai.js` | AI opponent and minimax algorithm |
| `js/board.js` | Board management, move validation, and rendering |
| `js/main.js` | Application initialization and event handling |

## 🧠 Core Engineering Concepts

This project demonstrates practical implementation of several software development concepts:

- **Object-Oriented Programming:** Organizing chess pieces and game logic into reusable structures.
- **Algorithm Design:** Implementing minimax search for AI decision-making.
- **Game State Management:** Maintaining consistent board states throughout gameplay.
- **Move Validation:** Applying chess rules to determine legal moves.
- **Modular Architecture:** Separating application responsibilities into dedicated JavaScript modules.
- **DOM Manipulation:** Dynamically rendering the board and responding to user interactions.
- **Responsive Design:** Creating an interface that adapts to different screen sizes.

## 🎯 Project Objectives

The primary objective of this project is to demonstrate how a complex, interactive application can be developed using fundamental web technologies without relying on third-party frameworks.

It also serves as a practical exploration of algorithms, application architecture, state management, and interactive frontend development.

## 🔮 Future Improvements

Potential enhancements include:

- Multiplayer gameplay.
- Difficulty selection for the AI opponent.
- Chess clocks and timed matches.
- Save and resume game functionality.
- PGN export and import.
- Improved AI evaluation and search optimization.
- Player statistics and game tracking.

## 👨‍💻 Author

**Elvis Amonde**

Full-Stack Developer | Founder, Prime Devs

Building practical software solutions through clean code, thoughtful architecture, and modern web technologies.

## 📄 License

This project is open-source. Add a LICENSE file to the repository to specify the terms under which others may use, modify, and distribute the code.