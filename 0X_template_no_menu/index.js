let gun
let sebs
let explosion
// =============================================================================
// index.js - start-up code, settings and the main menu
// =============================================================================
//
// THE PAGES (all live in index.html, one on top of the other)
//   page1  main menu         Start / Options / Scores buttons
//   page2  splash screen     logo + spinner, slides away when the game has loaded
//   page3  options           difficulty, brightness and sound
//   page4  Maze Haze         the platformer          -> maze.js
//   page5  Fill Holes        the ball-launching game -> fillholes.js
//   page6  Seb Shooter       the p5.js shooter       -> SebShooter.js
//   page7  scores            leaderboard + name box  -> scores.js
//   page8  final screen      total score of the run
//
// A RUN: Start! shuffles pages 4-6 into rowOfGames. Between minigames the
// splash page (page2) is shown as a load screen. When a minigame ends it calls
// finishMinigame(points), which removes it from the row and opens the next one.
// When the row is empty, page8 shows the total.
//
// Only the page with the class "show" is visible. shiftPage('#pageN')
// (api_lib/myApi.js) moves that class, and the CSS slides the pages up/down.
//
// SCRIPTS AND THEIR JOBS
//   index.js      (this file) menu, settings, calls the setup functions below
//   fillholes.js  Fill Holes game
//   maze.js       Maze Haze game
//   scores.js     Firebase high scores
//
// p5.js calls setup() once, after the page and every script has loaded.
// =============================================================================


// ---- Settings (changed on the options page) -------------------------------------

// difficulty: 1-100 (higher = harder). 1-33 easy (no mask), 34-66 normal, 67-100 hard.
// brightness: 1-100 (50 = normal).
// sound:      true / false.
const gameSettings = { difficulty: 50, brightness: 50, sound: true };

// Turns the difficulty number into 'easy', 'normal' or 'hard'.
function getDifficultyName() {
    const difficulty = gameSettings.difficulty;
    if (difficulty <= 33) return 'easy';
    if (difficulty <= 66) return 'normal';
    return 'hard';
}

// Plays a sound effect, but only if sound is switched on.
function playSound(file = '../api_lib/sounds/beep.mp3') {
    if (!gameSettings.sound) return;
    // play() returns a promise that fails if the browser blocks autoplay. Ignore that.
    new Audio(file).play().catch(() => { });
}

function preload(){
    gun = loadImage("./assest/Gun.png");
    sebs = loadImage("./assest/Sebman.png");
    explosion = loadImage("./assest/explotion-explode.gif");
}

function Sebsetup(){
  shotsH = document.getElementById("shotsH");
  sebShooterGame = new SebShooterGame('SebShooter');
}

// Puts the Seb Shooter back to the start, so it can be played again in a new run.
function Sebreset(){
  if (sebShooterGame) sebShooterGame.restart();
}

// Connects the options page controls to gameSettings.
function setupOptions() {
    const difficultySlider = document.getElementById('difficultyRange');
    const brightnessSlider = document.getElementById('brightnessRange');
    const soundSwitch = document.getElementById('soundSwitch');
    if (!difficultySlider || !brightnessSlider || !soundSwitch) return;

    // Load the settings saved last time, and show them on the controls.
    const saved = JSON.parse(localStorage.getItem('gameSettings') || '{}');
    Object.assign(gameSettings, saved);
    difficultySlider.value = gameSettings.difficulty;
    brightnessSlider.value = gameSettings.brightness;
    soundSwitch.checked = gameSettings.sound;

    // Runs once at start and again whenever any control changes.
    const applySettings = () => {
        // 1. Read the controls
        gameSettings.difficulty = Number(difficultySlider.value);
        gameSettings.brightness = Number(brightnessSlider.value);
        gameSettings.sound = soundSwitch.checked;

        // 2. Update the text next to each control
        document.getElementById('difficultyLabel').textContent =
            `${gameSettings.difficulty} (${getDifficultyName()})`;
        document.getElementById('brightnessLabel').textContent = gameSettings.brightness;
        document.getElementById('soundLabel').textContent = gameSettings.sound ? 'On' : 'Off';

        // 3. Brightness: 50 = normal, 1 = very dark, 100 = twice as bright
        document.querySelector('main').style.filter = `brightness(${gameSettings.brightness / 50})`;

        // 4. Remember the settings for next time
        localStorage.setItem('gameSettings', JSON.stringify(gameSettings));
    };

    [difficultySlider, brightnessSlider, soundSwitch].forEach(control => {
        control.addEventListener('input', applySettings);
    });
    applySettings();
}


// ---- A run: every minigame once, in a random order -------------------------------

const LOAD_SCREEN_MS = 2000;  // how long the splash page is shown between minigames
let rowOfGames = [];          // page numbers still to play; rowOfGames[0] is the current one
let runScore = 0;             // points collected so far in this run

// Start! button: shuffle the minigames and open the first one.
function startRun() {
    rowOfGames = shuffle(['4', '5', '6']); // shuffle() is a p5.js function
    runScore = 0;
    openNextMinigame();
}

// Each minigame calls this when it is over. Adds its points, drops it from
// the row and moves on to the next one (or to the final screen).
function finishMinigame(points = 0) {
    runScore += points;
    rowOfGames.shift();
    openNextMinigame();
}

// Shows the splash page as a load screen, then the next minigame,
// or the final screen when the row is empty.
function openNextMinigame() {
    document.getElementById('page2').classList.remove('hidden'); // window.onload hid it
    shiftPage('#page2');

    setTimeout(() => {
        if (rowOfGames.length === 0) {
            openFinalPage();
            return;
        }
        const pageNumber = rowOfGames[0];
        if (pageNumber === '4') mazeGame.restart();       // maze.js
        if (pageNumber === '5') fillHolesGame.restart();  // fillholes.js
        if (pageNumber === '6') Sebreset();               // above
        shiftPage('#page' + pageNumber);
    }, LOAD_SCREEN_MS);
}

// Page 8: the total score of the run.
function openFinalPage() {
    document.getElementById('finalScore').textContent = `Total score: ${runScore} points`;
    shiftPage('#page8');
}


// ---- Start-up ------------------------------------------------------------------

// When everything (images, fonts...) has loaded, fade out the splash screen.
window.onload = function () {
    const splashScreen = document.getElementById('page2');
    splashScreen.classList.add('hidden');
};

// Called once by p5.js.
function setup() {
    noCanvas(); // we draw on our own <canvas> elements, not on a p5 canvas

    // Start on the splash screen, then slide to the menu after a short moment.
    currentPage = '#page2';
    setTimeout(() => shiftPage('#page1'), 250);

    rowOfGames = ['4','5','6']

    // Main menu buttons.
    // SketchButton(canvasId, label, hoverColour, onClick, x, y, width, height)
    new SketchButton('myCanvas', 'Start!', 'lightblue', () => {
        startRun();
    }, 75, 50, 250, 110);

    new SketchButton('myCanvas', 'Options', 'orange', () => {
        shiftPage('#page3');
    }, 125, 180, 150, 70);

    new SketchButton('myCanvas', 'Scores', 'gold', () => {
        openScoreBoard(); // scores.js
    }, 125, 275, 150, 70);

    // Back button on the options page.
    new SketchButton('myCanvas2', 'Go Back!', 'lightgreen', () => {
        shiftPage('#page1');
    }, 125, 50, 150, 90);

    // Final screen buttons.
    new SketchButton('finalCanvas', 'Save score', 'gold', () => {
        openScorePageWithResult(runScore); // scores.js
    }, 15, 10, 175, 70);

    new SketchButton('finalCanvas', 'Main menu', 'orange', () => {
        shiftPage('#page1');
    }, 210, 10, 175, 70);

    // Set up each part of the game.
    setupOptions();
    setupFillHoles();
    Sebsetup();
    setupMazeHaze();
    setupScores();
}
