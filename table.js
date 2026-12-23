// Picking the brochure up off the table and putting it back.
// Uses stage, book, view, swiped, lightbox and render() from trifold.js.
const pickUpButton = document.querySelector(".pick-up");
const putBackButton = document.querySelector(".put-back");
let lowering = null;
let settling = null;
let resting = true; // lying still on the table

// Size the brochure to match the drawing (--brochure-w is in the drawing's units).
const scene = document.querySelector(".scene");

function fitToTable() {
    const css = getComputedStyle(stage);
    const unit = scene.offsetWidth / css.getPropertyValue("--scene-w");
    const panel = parseFloat(getComputedStyle(book).width) / 3;
    stage.style.setProperty("--table-scale", (css.getPropertyValue("--brochure-w") * unit) / panel);
}

// Snap into place, without sliding, when the page opens, resizes or a phone is turned.
function snapToTable() {
    stage.classList.remove("ready");
    stage.classList.toggle("resting", resting);
    fitToTable();
    document.querySelector(".lift").getBoundingClientRect(); // apply it before animations go back on
    stage.classList.add("ready");
}

window.addEventListener("resize", snapToTable);

// ---------- Moving the brochure around the table ----------

// How the drawing is seen. Same numbers as tools/draw_table.py: change them there first.
const VIEW = { focal: 1031, eye: 240, middle: 480, distance: 1381, side: -70, height: 637, turn: 32.7 };
const TABLE = { width: 718, depth: 371 };
const CORNER = { x: 127, y: 284 };  // top left of the drawing (its viewBox)
const SIZE = 90;                    // the brochure's width on the table
const EDGE = 10;                    // gap to keep from the table's edges
const radians = (deg) => (deg * Math.PI) / 180;
const sin = Math.sin(radians(VIEW.turn));
const cos = Math.cos(radians(VIEW.turn));

// Middle of the brochure on the table: u runs left to right, v front to back, 0, 0 is the middle.
let spot = { u: 40, v: -38 };

// How far the middle can go before a corner would hang over the edge.
const css = getComputedStyle(stage);
const angle = radians(parseFloat(css.getPropertyValue("--turn")) - VIEW.turn);
const long = SIZE * css.getPropertyValue("--panel-ratio");
const reach = {
    u: (TABLE.width - SIZE * Math.abs(Math.cos(angle)) - long * Math.abs(Math.sin(angle))) / 2 - EDGE,
    v: (TABLE.depth - SIZE * Math.abs(Math.sin(angle)) - long * Math.abs(Math.cos(angle))) / 2 - EDGE,
};
const clamp = (n, limit) => Math.min(limit, Math.max(-limit, n));

// Lay the brochure at a spot, in the table's perspective.
function place(u, v) {
    spot = { u: clamp(u, reach.u), v: clamp(v, reach.v) };
    const scale = VIEW.focal / (VIEW.distance - spot.u * sin + spot.v * cos);
    const across = (VIEW.side + spot.u * cos + spot.v * sin) * scale;
    const down = VIEW.height * scale;
    const tilt = Math.acos(down / VIEW.focal);
    const set = (name, value) => stage.style.setProperty(name, value);
    set("--brochure-x", VIEW.middle + across - CORNER.x);
    set("--brochure-y", VIEW.eye + down - CORNER.y);
    set("--brochure-w", SIZE * scale);
    set("--tilt", `${tilt}rad`);
    set("--lean", `${Math.atan(across / down)}rad`);
    set("--depth", `perspective(calc(${VIEW.focal * Math.sin(tilt)} * var(--s)))`);
    fitToTable();
}

// The spot on the table under a point on the screen.
function spotAt(x, y) {
    const box = scene.getBoundingClientRect();
    const unit = box.width / css.getPropertyValue("--scene-w");
    const across = (x - box.left) / unit + CORNER.x - VIEW.middle;
    const down = Math.max((y - box.top) / unit + CORNER.y - VIEW.eye, 150);
    const scale = down / VIEW.height;
    const a = VIEW.distance - VIEW.focal / scale;
    const b = across / scale - VIEW.side;
    return { u: a * sin + b * cos, v: b * sin - a * cos };
}

let drag = null;
let dragged = false; // so letting go doesn't count as a click

pickUpButton.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (!resting || e.button !== 0 || drag) return;
    const at = spotAt(e.clientX, e.clientY);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, u: spot.u - at.u, v: spot.v - at.v };
    pickUpButton.setPointerCapture(e.pointerId);
});

pickUpButton.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    // A small wobble while clicking is still a click.
    if (!dragged && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    dragged = true;
    stage.classList.add("dragging");
    const at = spotAt(e.clientX, e.clientY);
    place(at.u + drag.u, at.v + drag.v);
});

function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove("dragging");
}
pickUpButton.addEventListener("pointerup", drop);
pickUpButton.addEventListener("pointercancel", drop);

// The arrow keys move it too.
pickUpButton.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[e.key];
    if (!step || !resting) return;
    e.preventDefault();
    place(spot.u + step[0], spot.v + step[1]);
});

place(spot.u, spot.v);
snapToTable();
book.inert = true; // nothing inside it can be reached until it is picked up

// Runs once the brochure has finished moving.
function afterMove(done) {
    clearTimeout(settling);
    const time = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--lift-time"));
    settling = setTimeout(done, time + 50);
}

function pickUp() {
    resting = false;
    snapToTable();
    afterMove(() => stage.classList.remove("in-3d"));
    stage.classList.remove("on-table");
    book.inert = false;
    putBackButton.focus({ preventScroll: true });
}

function putBack() {
    if (lowering || stage.classList.contains("on-table")) return;

    voiceAudio.pause();

    // Fold it shut first, then lay it down.
    const wasOpen = openColumns().length > 1;
    book.classList.remove("flipped");
    for (const p of book.querySelectorAll(".page")) {
        p.classList.remove("flipped");
        p.classList.toggle("top", p === p1);
    }
    view = 0;
    render();

    const flip = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--flip-duration"));
    lowering = setTimeout(() => {
        lowering = null;
        // If someone reopened a flap in the meantime, leave it in their hands.
        if (openColumns().length > 1) return;
        stage.classList.add("in-3d", "on-table");
        book.inert = true;
        afterMove(() => {
            resting = true;
            snapToTable();
        });
        pickUpButton.focus({ preventScroll: true });
    }, wasOpen ? flip : 0);
}

pickUpButton.addEventListener("click", (e) => {
    // Don't let the same click reach the table and put it straight back.
    e.stopPropagation();
    if (dragged && e.detail > 0) return; // e.detail is 0 for the keyboard
    pickUp();
});
putBackButton.addEventListener("click", putBack);

// Clicking the table also puts it back.
stage.addEventListener("click", (e) => {
    if (swiped || stage.classList.contains("in-3d") || e.target.closest(".page, button, .dots")) return;
    putBack();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.open) putBack();
});
