//@ts-check

// const APPLE = "\u{1f34e}";
const APPLE = "\x1b[31mO\x1b[0m";
const BODY = "\x1b[34mO\x1b[0m";
const SIZE = 20;
const FRAME_SECOND = 3;

interface ToString {
    toString(): string;
}

function echo (value: string) {
    process.stdout.write(value);
}

function impact (a: Position, b: Position) {
    return a.x === b.x && a.y === b.y;
}

class View {
    clear () {
        echo('\x1b[2J\x1b[H');
        for (let y = 0; y <= SIZE; y++) this.setPixel(-1, y, "#");
        for (let y = 0; y <= SIZE; y++) this.setPixel(SIZE, y, "#");
        for (let x = 0; x <= SIZE + 1; x++) this.setPixel(x - 1, -1, "#");
        for (let x = 0; x <= SIZE + 1; x++) this.setPixel(x - 1, SIZE, "#");
    }

    setPixel (x: number, y: number, char: string) {
        echo(`\x1b[${y + 2};${x + 2}H${char}`);
    }
}

class Position implements ToString {
    private _x: number = 0;
    private _y: number = 0;
    oldPosition: { x: number, y: number } = { x: 0, y: 0 };

    get x() {
        return this._x;
    }

    set x(value: number) {
        if (value < 0) value = SIZE - 1;
        if (value >= SIZE) value = 0;
        this.oldPosition.x = this._x;
        this._x = value;
    }

    get y() {
        return this._y;
    }

    set y(value: number) {
        if (value < 0) value = SIZE - 1;
        if (value >= SIZE) value = 0;
        this.oldPosition.y = this._y;
        this._y = value;
    }

    randomize () {
        this.x = Math.floor(Math.random() * SIZE);
        this.y = Math.floor(Math.random() * SIZE);
    }

    setPosition (x: number, y: number) {
        this.x = x;
        this.y = y;
    }

    move (dx: number, dy: number) {
        this.x += dx;
        this.y += dy;

        if (this.x < 0) this.x = SIZE - 1;
        if (this.x >= SIZE) this.x = 0;
        if (this.y < 0) this.y = SIZE - 1;
        if (this.y >= SIZE) this.y = 0;
    }

    toString(): string {
        return `(${this.x}, ${this.y})`;
    }
}

class Apple extends Position implements ToString {
    private static index: number = 0;
    private _id: number;

    constructor () {
        super();
        this.randomize();
        this._id = ++Apple.index;
    }

    draw (view: View) {
        view.setPixel(this.x, this.y, APPLE);
    }

    toString(): string {
        return `Apple #${this._id} at ${super.toString()}`;
    }

}

class Body extends Position implements ToString {
    private _parent: Body | null = null;

    get parent() {
        return this._parent;
    }

    set parent(value: Body | null) {
        if (this._parent) {
            this._parent.parent = value;
            return;
        }
        this._parent = value;
        if (value)
            value.setPosition(this.oldPosition.x, this.oldPosition.y);
    }

    draw (view: View) {
        view.setPixel(this.x, this.y, BODY);
        if (this.parent) {
            this.parent.setPosition(this.oldPosition.x, this.oldPosition.y);
            this.parent.draw(view);
        }
    }
    
    toString(): string {
        return `Body at ${super.toString()} - Parent: ${this.parent ? this.parent.toString() : "null"}`;
    }
}

class Snake extends Position {
    private apples: Apple[];
    private score: Score;
    body: Body = new Body();
    direction: { x: number, y: number } = { x: 0, y: 0 };

    constructor (
        apples: Apple[],
        score: Score
    ) {
        super();
        this.apples = apples;
        this.score = score;
        this.direction.x = 1;
        this.direction.y = 0;
    }

    up () { this.direction.x = 0; this.direction.y = -1; }
    down () { this.direction.x = 0; this.direction.y = 1; }
    left () { this.direction.x = -1; this.direction.y = 0; }
    right () { this.direction.x = 1; this.direction.y = 0; }

    private applesImpact () {
        let result = false;
        this.apples.forEach(apple => {
            if (impact(this, apple)) {
                this.score.inc();
                apple.randomize();
                const newBody = new Body();
                this.body.parent = newBody;
                result = true;
            }
        })
        return result;
    }

    bodyImpact (parent: Body | null) {
        if (!parent) return;
        const firstBody = this.body;
        if (impact(parent, firstBody)) {
            view.setPixel(0, SIZE + 2, `Game Over!\n Final Score: ${this.score.value}\n`);
            Cursor.showCursor();
            process.exit();
        } else {
            this.bodyImpact(parent.parent);
        }
    }

    draw (view: View) {
        this.move(this.direction.x, this.direction.y);
        this.body.setPosition(this.x, this.y);
        if(!this.applesImpact())
            this.bodyImpact(this.body.parent);
        this.body.draw(view);
    }
}

class Score {
    value: number = 0;
    inc () { this.value++; }
    draw (view: View) {
        view.setPixel(0, SIZE + 1, `Score: ${this.value}`);
    }
}

const view = new View();
const apples = new Array(8).fill(null).map(() => new Apple());
const score = new Score();
const snake = new Snake(apples, score);

const Cursor = {
    removeCursor: () => echo("\x1b[?25l"),
    showCursor: () => echo("\x1b[?25h"),
}

Cursor.removeCursor();
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.setEncoding('utf8');

process.stdin.on('data', (key:string) => {
    if (key === 'w') snake.up();
    if (key === 's') snake.down();
    if (key === 'a') snake.left();
    if (key === 'd') snake.right();
    if (key === '\u0003' || key === '\u001b') {
        view.clear();
        Cursor.showCursor();
        process.exit();
    }
})


setInterval(() => {
    view.clear();
    apples.forEach(apple => apple.draw(view));
    snake.draw(view);
    score.draw(view);
}, 1000 / FRAME_SECOND);