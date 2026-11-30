let gun

window.onload = function () {
    const loadingScreen = document.getElementById("page2");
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
//   page6  (placeholder)
//   page7  scores            leaderboard + name box  -> scores.js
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
    gun = loadImage("./assest/Gun.png")
    sebs = loadImage("./assest/Sebman.png")
}

function Sebsetup(){
  dead = false
  shots = 6
  shotsH = document.getElementById("shotsH")
  shotsH.innerHTML = `<h2>${shots} shots</h2>`
  
  canvas = createCanvas(canvasWidth(), windowHeight)
  shoot = new SebShootingBall(160, 320, 80, gun, 6, 12, null, [true, true, true, true])
  SebOpps = []
  SebOpps.push(new SebBall(800, 500, 80, sebs, '#10dddd', -2, 0, [true, true, true, true]))
  SebOpps.push(new SebBall(1000, 300, 80, sebs, '#10dddd', -2, 0, [true, true, true, true]))
  SebOpps.push(new SebBall(1300, 100, 80, sebs, '#10dddd', -2, 0, [true, true, true, true]))
  SebOpps.push(new SebBall(1500, 700, 80, sebs, '#10dddd', -2, 0, [true, true, true, true]))

}

const buttonsByCanvas = new WeakMap();

class SketchButton {
    constructor(canvasId, label, hoverFill, onClick, x, y, width = 200, height = 100) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas "${canvasId}" was not found.`);
        }

        if (typeof onClick !== 'function') {
            throw new TypeError('SketchButton onClick must be a function.');
        }
        if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
            throw new RangeError('SketchButton position and dimensions must be finite, with positive width and height.');
        }

        this.context = this.canvas.getContext('2d');
        if (!this.context) {
            throw new Error(`Canvas "${canvasId}" does not support 2D drawing.`);
        }

        this.roughCanvas = rough.canvas(this.canvas);
        this.label = label;
        this.hoverFill = hoverFill;
        this.onClick = onClick;
        this.bounds = { x, y, width, height };
        this.hovered = false;

        let buttons = buttonsByCanvas.get(this.canvas);
        if (!buttons) {
            buttons = [];
            buttonsByCanvas.set(this.canvas, buttons);
            this.canvas.addEventListener('mousemove', event => this.handleMouseMove(event));
            this.canvas.addEventListener('mouseleave', () => this.handleMouseLeave());
            this.canvas.addEventListener('click', event => {
                const target = [...buttons].reverse().find(button => button.contains(event));
                if (target) target.onClick();
            });
        }
        buttons.push(this);

        this.draw();
    }

    contains(event) {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return false;

        const x = (event.clientX - rect.left) * this.canvas.width / rect.width;
        const y = (event.clientY - rect.top) * this.canvas.height / rect.height;
        const { x: left, y: top, width, height } = this.bounds;

        return x >= left && x <= left + width &&
            y >= top && y <= top + height;
    }

    handleMouseMove(event) {
        let changed = false;
        let hoveredButton = false;
        for (const button of buttonsByCanvas.get(this.canvas)) {
            const hovered = button.contains(event);
            if (hovered) hoveredButton = true;
            if (button.hovered !== hovered) {
                button.hovered = hovered;
                changed = true;
            }
        }
        this.canvas.style.cursor = hoveredButton ? 'pointer' : 'default';
        if (changed) this.draw();
    }

    handleMouseLeave() {
        let changed = false;
        for (const button of buttonsByCanvas.get(this.canvas)) {
            if (button.hovered) {
                button.hovered = false;
                changed = true;
            }
        }
        this.canvas.style.cursor = 'default';
        if (changed) this.draw();
    }

    draw() {
        const context = this.context;
        context.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (const button of buttonsByCanvas.get(this.canvas)) {
            button.drawButton();
        }
    }

    drawButton() {
        const { x, y, width, height } = this.bounds;
        const { context } = this;
        this.roughCanvas.rectangle(x, y, width, height, {
            fill: this.hovered ? this.hoverFill : 'pink',
            fillStyle: this.hovered ? 'cross-hatch' : 'hachure'
        });

        context.font = '16px "Cabin Sketch", cursive, sans-serif';
        context.fillStyle = '#000000';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(this.label, x + width / 2, y + height / 2);
    }
// Connects the options page controls to gameSettings.
function setupOptions() {
    const difficultySlider = document.getElementById('difficultyRange');
    const brightnessSlider = document.getElementById('brightnessRange');
    const soundSwitch = document.getElementById('soundSwitch');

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
    new SketchButton('myCanvas', 'Start!', 'lightblue', () => {
        shiftPage('#page6');

    // Main menu buttons.
    // SketchButton(canvasId, label, hoverColour, onClick, x, y, width, height)
    new SketchButton('myCanvas', 'Start!', 'lightblue', () => {
        shiftPage('#page4');
    }, 75, 50, 250, 110);

    new SketchButton('myCanvas', 'Options', 'orange', () => {
        shiftPage('#page3');
    }, 125, 180, 150, 70);

    new SketchButton('myCanvas', 'Scores', 'gold', () => {
        openScoreBoard(); // scores.js
    }, 125, 275, 150, 70);


    setupFillHoles();
    Sebsetup();
    // Back button on the options page.
    new SketchButton('myCanvas2', 'Go Back!', 'lightgreen', () => {
        shiftPage('#page1');
    }, 125, 50, 150, 90);

    // Set up each part of the game.
    setupOptions();
    setupFillHoles();  // fillholes.js
    setupMazeHaze();   // maze.js
    setupScores();     // scores.js
}
