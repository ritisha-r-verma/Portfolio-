const stage = document.querySelector(".stage");
const book = document.querySelector("#book");
const p1 = document.querySelector("#p1");
const p2 = document.querySelector("#p2");
const caseStudyLink = document.querySelector("#case-study-link");
const dots = document.querySelectorAll(".dots button");

// Which column is on screen (mobile only): -1 left, 0 middle, 1 right.
// Columns are counted from the book's own point of view, before it is turned over.
let view = 0;

// The columns that currently have something in them.
function openColumns() {
    const cols = [0];
    if (p1.classList.contains("flipped") || book.classList.contains("flipped")) cols.unshift(-1);
    if (p2.classList.contains("flipped") || book.classList.contains("flipped")) cols.push(1);
    return cols;
}

function render() {
    const cols = openColumns();
    if (!cols.includes(view)) view = 0;

    // Turning the book over mirrors it, so its left column appears on the right.
    const mirror = book.classList.contains("flipped") ? -1 : 1;
    const onScreen = view * mirror;
    stage.style.setProperty("--view", onScreen);
    stage.classList.toggle("open", cols.length > 1);

    for (const dot of dots) {
        const col = Number(dot.dataset.col);
        dot.hidden = !cols.includes(col * mirror);
        dot.classList.toggle("active", col === onScreen);
    }
}

let swiped = false;

for (const p of document.getElementsByClassName("page")) {
    p.onclick = function () {
        if (swiped) return;
        if (p.id == "p3") {
            book.classList.toggle("flipped");
            view = 0;
        } else {
            p.classList.toggle("flipped");
            for (const pel of document.getElementsByClassName("page")) {
                pel.classList.remove("top");
            }
            p.classList.add("top");
            // Follow the flap that just opened; it lands in the outer column.
            if (p.classList.contains("flipped")) view = p === p1 ? -1 : 1;
        }
        render();
    };
}

for (const dot of dots) {
    dot.onclick = function () {
        const mirror = book.classList.contains("flipped") ? -1 : 1;
        view = Number(dot.dataset.col) * mirror;
        render();
    };
}

// Enlarge the phone, watch or glasses in an overlay.
const lightbox = document.querySelector(".lightbox");
const lightboxImg = lightbox.querySelector("img");
const lightboxCaption = lightbox.querySelector("figcaption");

for (const device of document.querySelectorAll(".device")) {
    device.addEventListener("click", (e) => {
        // Don't also fold the panel the mockup sits on.
        e.stopPropagation();
        if (swiped) return;
        // Clear the last picture first, so it never flashes up while this one loads.
        lightboxImg.removeAttribute("src");
        lightboxImg.width = device.dataset.width;
        lightboxImg.height = device.dataset.height;
        lightboxImg.alt = device.querySelector("img").alt;
        lightboxImg.src = device.dataset.large;
        lightboxCaption.textContent = device.dataset.caption;
        lightbox.showModal();
    });
}

// Close with the button or by clicking outside the picture. Esc works by default.
lightbox.addEventListener("click", (e) => {
    if (!e.target.closest("img, figcaption")) lightbox.close();
});

// Swipe between open panels on touch screens.
// Follow the link without also turning the brochure over.
caseStudyLink.addEventListener("click", (e) => {
    e.stopPropagation();
    if (swiped) e.preventDefault();
});

let startX = null;
let startY = null;

stage.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    swiped = false;
}, { passive: true });

stage.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;

    swiped = true;
    setTimeout(() => { swiped = false; }, 350);

    const mirror = book.classList.contains("flipped") ? -1 : 1;
    const cols = openColumns().map((c) => c * mirror).sort((a, b) => a - b);
    const onScreen = view * mirror;
    const i = cols.indexOf(onScreen);
    const next = dx < 0 ? cols[i + 1] : cols[i - 1];
    if (next !== undefined) {
        view = next * mirror;
        render();
    }
});

render();
