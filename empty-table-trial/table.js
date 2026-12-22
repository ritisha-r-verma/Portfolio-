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
snapToTable();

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
    putBackButton.focus({ preventScroll: true });
}

function putBack() {
    if (lowering || stage.classList.contains("on-table")) return;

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
