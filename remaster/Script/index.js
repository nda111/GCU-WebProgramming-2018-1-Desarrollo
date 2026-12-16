const glows = [...document.querySelectorAll(".glow")];
const scenes = [...document.querySelectorAll(".scene")];
const LAST = scenes.length - 1; // 장면들이 전체 스크롤을 똑같이 나눠 갖는다
const logo = document.getElementById("logo");
const line = document.getElementById("line");
const strokes = [...logo.querySelectorAll(".ink path")].map(path => {
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    return { path, length };
});

// 장면별 선의 [왼쪽, 너비] (무대 너비에 대한 비율)
const lines = [[0, 0], [0, 0], [0, .5], [.5, .5], [0, 1], [.4, .2]];
const mix = (a, b, x) => a + (b - a) * x;

// 아래쪽 버튼: 글마다 필요한 크기를 재 두고, 이웃한 두 크기 사이를 잇는다
const next = document.getElementById("next");
const labels = [...next.querySelectorAll(".label")];
let sizes = [], here = 0;

function measure() {
    sizes = labels.map(label => {
        const text = label.querySelector(`[lang="${document.documentElement.lang}"]`);
        return [text.offsetWidth, text.offsetHeight];
    });
}
function drawNext(t) {
    const i = Math.min(LAST - 1, Math.floor(t));
    const k = smooth(t - i);
    const [w, h] = [0, 1].map(n => mix(sizes[i][n], sizes[i + 1][n], k));
    next.style.setProperty("--w", w + "px");
    next.style.setProperty("--h", h + "px");
    next.style.setProperty("--q", i ? 1 : k);
    here = Math.round(t);
    labels.forEach((label, n) => {
        label.style.setProperty("--a", n === i ? 1 - k : n === i + 1 ? k : 0);
    });
    rider.sync();
    // 화면에는 글이 겹쳐 있으므로 읽어 주는 이름은 따로 정한다
    next.setAttribute("aria-label", labels[here].querySelector(`[lang="${document.documentElement.lang}"]`).textContent);
}

function draw(p) {
    const t = p * LAST;
    drawNext(t);

    scenes.forEach((scene, i) => {
        const d = t - i;
        const v = smooth((.56 - Math.abs(d)) / .4);
        glows[i].style.setProperty("--v", smooth(1 - Math.abs(d)));
        scene.style.setProperty("--v", v);
        scene.style.setProperty("--d", d); // 멈추는 구간 없이 계속 움직인다
        scene.classList.toggle("on", v > 0);
    });

    // 처음에는 버튼만 있고, 로고는 아직 없다
    logo.style.visibility = t < .01 ? "hidden" : "visible";

    // 로고: 첫 구간에서 그려지고, 다음 구간에서 머리글 자리로 올라간다
    for (const { path, length } of strokes)
        path.style.strokeDashoffset = length * (1 - clamp(t));

    const up = clamp(t - 1);
    const w = logo.offsetWidth, h = logo.offsetHeight;
    const small = Math.min(innerWidth * .62, innerHeight * .62, 460) / w;
    const y = mix(innerHeight * .42 - h / 2, innerHeight * .045, up);
    logo.style.transform = `translate(-50%, ${y}px) scale(${mix(1, small, up)})`;

    // 선: 이웃한 두 장면의 위치를 잇는다
    const i = Math.min(LAST - 1, Math.floor(t));
    const k = t - i;
    const side = parseFloat(getComputedStyle(scenes[2].querySelector("h1")).left);
    const span = innerWidth - side * 2;
    line.style.left = side + span * mix(lines[i][0], lines[i + 1][0], k) + "px";
    line.style.width = span * mix(lines[i][1], lines[i + 1][1], k) + "px";
}
measure();
onScrollRate(draw);

function remeasure() {
    measure();
    drawNext(getScroll() * LAST);
}
// 크기 변경은 그리기 전에 다시 재야 하므로 먼저(capture) 처리한다
addEventListener("resize", remeasure, true);
document.fonts.ready.then(remeasure);
document.fonts.addEventListener("loadingdone", remeasure);
document.addEventListener("langchange", () => {
    next.classList.add("morph");
    remeasure();
    setTimeout(() => next.classList.remove("morph"), 500);
});

function onReturn() {
    scrollToRate(0, 2000);
    labels[0].innerHTML =
        '<span lang="ko">한 번 더 해보실래요?</span><span lang="en">Want to go again?</span>';
    remeasure();
}
logo.addEventListener("click", onReturn);

// 이동하는 도중에 또 누르면 가려던 곳의 다음으로 간다
let aim = 0, arrive = 0;
next.addEventListener("click", event => {
    rider.start(event);
    const now = performance.now() < arrive ? aim : here;
    aim = now === LAST ? 0 : now + 1;
    arrive = performance.now() + 1400;
    if (aim) scrollToRate(aim / LAST);
    else onReturn();
});
for (const type of ["wheel", "keydown"]) addEventListener(type, () => arrive = 0, { passive: true });
