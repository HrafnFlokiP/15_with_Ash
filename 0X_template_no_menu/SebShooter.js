// =============================================================================
// SebShooter.js - hand-drawn target shooter (page 6)
//
// The game uses the shared CanvasItem/MiniGame classes for rough.js rendering.
// Move the gun with W/S or the up/down arrows, then press Space to fire.
// Destroying a Seb earns points; letting one reach the gun ends the round.
// =============================================================================

// Scoring is shared with the final-score calculation in scores.js.
const SEB_POINTS_PER_KILL = 250;
const SEB_POINTS_PER_BULLETLEFT = 100
const SEB_COUNT = 4;
const SEB_EXPLOSION_DURATION_MS = 1000;
const SebOpp_Speed = { easy: -20, normal: -70, hard: -120 };

let shots

let sebShooterGame = null;

// p5 images can expose their drawable canvas through different properties.
function sebImageSource(image) {
    if (!image) return null;
    if (image.canvas) return image.canvas;
    if (image.elt) return image.elt;
    return image;
}

class SebTarget extends CanvasItem {
    static layer = 2;

    constructor(canvasId, x, y) {
        super(canvasId, 'SebTarget');
        this.x = x;
        this.y = y;
        this.diameter = 82;
        this.seed = Math.floor(Math.random() * 2 ** 31);
        this.exploding = false;
        this.destroyed = false;
        this.explosionAt = 0;
    }

    bindEvents() {}

    update(deltaTime) {
        if (this.exploding) {
            if (performance.now() - this.explosionAt >= SEB_EXPLOSION_DURATION_MS) this.destroyed = true;
            return;
        }
        // Targets travel left toward the gun.
        this.x += SebOpp_Speed[getDifficultyName()] * deltaTime;
    }

    destruct() {
        if (this.exploding) return;
        this.exploding = true;
        this.explosionAt = performance.now();
    }

    paint() {
        const radius = this.diameter / 2;
        if (this.exploding) {
            const elapsed = performance.now() - this.explosionAt;
            // Canvas drawImage does not advance p5 GIF frames, so select one on each redraw.
            if (typeof explosion !== 'undefined' && typeof explosion.numFrames === 'function' &&
                typeof explosion.setFrame === 'function') {
                const frameCount = explosion.numFrames();
                if (frameCount > 1) {
                    const frame = Math.min(
                        frameCount - 1,
                        Math.floor(elapsed / SEB_EXPLOSION_DURATION_MS * frameCount)
                    );
                    explosion.setFrame(frame);
                }
            }
            const explosionSource = sebImageSource(typeof explosion !== 'undefined' ? explosion : null);
            if (explosionSource) {
                this.context.save();
                this.context.drawImage(
                    explosionSource,
                    this.x - radius,
                    this.y - radius,
                    this.diameter,
                    this.diameter
                );
                this.context.restore();
            }
            return;
        }

        const sebSource = sebImageSource(typeof sebs !== 'undefined' ? sebs : null);
        if (sebSource) {
            this.context.save();
            this.context.drawImage(
                sebSource,
                this.x - radius,
                this.y - radius,
                this.diameter,
                this.diameter
            );
            this.context.restore();
        }

        void radius;
    }

    containsPoint() {
        return false;
    }
}

class SebBullet extends CanvasItem {
    static layer = 4;

    constructor(canvasId, x, y) {
        super(canvasId, 'SebBullet');
        this.x = x;
        this.y = y;
        this.diameter = 18;
        this.speed = 760;
        this.destroyed = false;
        this.seed = Math.floor(Math.random() * 2 ** 31);
    }

    bindEvents() {}

    update(deltaTime) {
        this.x += this.speed * deltaTime;
        if (this.x > this.canvas.width + 30) this.destroyed = true;
    }

    hit(target) {
        return !target.destroyed &&
            !target.exploding &&
            Math.hypot(this.x - target.x, this.y - target.y) < (this.diameter + target.diameter) / 2;
    }

    paint() {
        this.roughCanvas.circle(this.x, this.y, this.diameter, {
            fill: '#111',
            fillStyle: 'hachure',
            seed: this.seed
        });
    }
}

class SebGun extends CanvasItem {
    static layer = 3;

    constructor(canvasId, game) {
        super(canvasId, 'SebGun');
        this.game = game;
        this.x = 160;
        this.y = 500;
        this.speed = 280;
        this.keys = new Set();
        this.seed = 481516;
        this.bindKeys();
    }


    bindKeys() {
        window.addEventListener('keydown', event => {
            // Ignore input while another page is active.
            if (!isCanvasOnScreen(this.canvas)) return;
            const key = event.key.toLowerCase();
            if (['arrowup', 'arrowdown', 'w', 's'].includes(key)) {
                event.preventDefault();
                this.keys.add(key);
                this.game.startAnimation();
            }
            if (event.code === 'Space') {
                event.preventDefault();
                if (event.repeat) return;
                this.game.shoot();
            }
        });
        window.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()));
        window.addEventListener('blur', () => this.keys.clear());
    }

    update(deltaTime) {
        // Opposing keys cancel out; clamp movement so the gun stays on screen.
        const up = this.keys.has('arrowup') || this.keys.has('w');
        const down = this.keys.has('arrowdown') || this.keys.has('s');
        const direction = (down ? 1 : 0) - (up ? 1 : 0);
        this.y += direction * this.speed * deltaTime;
        this.y = Math.max(90, Math.min(this.canvas.height - 90, this.y));
    }

    shoot() {
        if (this.game.done || this.game.shots <= 0) return;
        this.game.shots--;
        this.game.bullets.push(new SebBullet(this.canvas.id, this.x + 82, this.y));
        this.game.updateShots();
        this.game.startAnimation();
    }

    paint() {
        const gunSource = sebImageSource(typeof gun !== 'undefined' ? gun : null);
        if (gunSource) {
            this.context.save();
            this.context.drawImage(
                gunSource,
                this.x - 55,
                this.y - 55,
                150,
                110
            );
            this.context.restore();
        }
    }
}

class SebShooterGame extends MiniGame {
    setup() {
        // The game loop starts on restart(), when this minigame is selected.
        this.done = false;
        this.shots = 6;
        this.targets = [];
        this.bullets = [];
        this.lastTimestamp = 0;
        this.animationId = null;
        this.targetKilled = 0;

        this.gun = new SebGun(this.canvasId, this);
        new TextLabel(this.canvasId, () => `Shots: ${this.shots}`, 840, 58, {
            size: 34, align: 'right'
        });
        new TextLabel(this.canvasId, () => this.done ? 'Round over' : 'Aim with W/S or arrows  |  Shoot with Space',
            500, 950, { size: 28, align: 'center' });
    }

    restart() {
        this.done = false;
        this.shots = 6;
        this.targetKilled = 0;
        this.gun.keys.clear();
        this.gun.y = 500;

        for (const target of this.targets) target.unregister();
        for (const bullet of this.bullets) bullet.unregister();
        this.targets = [];
        this.bullets = [];

        const placements = [
            [820, 160, -95],
            [940, 330, -115],
            [820, 610, -105],
            [940, 820, -125]
        ];
        for (const [x, y, speed] of placements) {
            this.targets.push(new SebTarget(this.canvasId, x, y, speed));
        }

        this.updateShots();
        this.gun.redraw();
        this.startAnimation();
    }

    updateShots() {
        const label = document.getElementById('shotsH');
        if (label) label.textContent = `${this.shots} shots`;
    }

    shoot() {
        this.gun.shoot();
    }

    startAnimation() {
        if (this.animationId !== null) return;
        this.lastTimestamp = 0;
        this.animationId = requestAnimationFrame(timestamp => this.animate(timestamp));
    }

    animate(timestamp) {
        const deltaTime = this.lastTimestamp === 0
            ? 0
            // Cap long pauses so returning to the tab cannot teleport game objects.
            : Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
        this.lastTimestamp = timestamp;

        if (isCanvasOnScreen(this.gun.canvas) && !this.done) {
            this.update(deltaTime);
        }
        this.gun.redraw();

        if (!this.done) {
            this.animationId = requestAnimationFrame(nextTimestamp => this.animate(nextTimestamp));
        } else {
            this.animationId = null;
        }
    }

    update(deltaTime) {
        this.gun.update(deltaTime);

        for (const target of this.targets) target.update(deltaTime);
        for (const bullet of this.bullets) bullet.update(deltaTime);

        for (const bullet of this.bullets) {
            if (bullet.destroyed) continue;
            for (const target of this.targets) {
                if (bullet.hit(target)) {
                    target.destruct();
                    bullet.destroyed = true;
                    this.targetKilled++;
                    break;
                }
            }
        }

        for (const bullet of this.bullets) {
            if (bullet.destroyed) bullet.unregister();
        }
        this.bullets = this.bullets.filter(bullet => !bullet.destroyed);

        for (const target of this.targets) {
            if (!target.exploding && target.x - target.diameter / 2 < 160) {
                this.finishRound();
                return;
            }
        }

        for (const target of this.targets) {
            if (target.destroyed) target.unregister();
        }
        this.targets = this.targets.filter(target => !target.destroyed);

        if (this.targets.length === 0) {
            this.finishRound();
            return;
        }

        if (this.shots === 0 && this.bullets.length === 0 &&
            !this.targets.some(target => target.exploding)) {
            this.finishRound();
        }
    }

    finishRound() {
        if (this.done) return;
        this.done = true;
        playSound();
        // Award points only for targets that were hit.
        let Pointmeloint = this.targetKilled * SEB_POINTS_PER_KILL + SEB_POINTS_PER_BULLETLEFT * this.shots
        finishMinigame(Pointmeloint);
    }
}

// Called once during page setup; Sebreset() starts each new run.
function Sebsetup() {
    sebShooterGame = new SebShooterGame('SebShooter');
}

function Sebreset() {
    if (sebShooterGame) sebShooterGame.restart();
}
