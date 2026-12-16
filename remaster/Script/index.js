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

function draw(p) {
    const t = p * LAST;

    scenes.forEach((scene, i) => {
        const d = t - i;
        const v = smooth((.56 - Math.abs(d)) / .28);
        glows[i].style.setProperty("--v", smooth(1 - Math.abs(d)));
        scene.style.setProperty("--v", v);
        scene.style.setProperty("--d", Math.sign(d) * Math.max(0, Math.abs(d) - .2));
        scene.classList.toggle("on", v > 0);
    });

    // 로고: 첫 구간에서 그려지고, 다음 구간에서 머리글 자리로 올라간다
    for (const { path, length } of strokes)
        path.style.strokeDashoffset = length * (1 - clamp(t / .85));

    const up = smooth((t - 1.15) / .6);
    const w = logo.offsetWidth, h = logo.offsetHeight;
    const small = Math.min(innerWidth * .62, innerHeight * .62, 460) / w;
    const y = mix(innerHeight * .42 - h / 2, innerHeight * .045, up);
    logo.style.transform = `translate(-50%, ${y}px) scale(${mix(1, small, up)})`;

    // 선: 이웃한 두 장면의 위치를 잇는다
    const i = Math.min(LAST - 1, Math.floor(t));
    const k = smooth((t - i - .2) / .6);
    const side = parseFloat(getComputedStyle(scenes[2].querySelector("h1")).left);
    const span = innerWidth - side * 2;
    line.style.left = side + span * mix(lines[i][0], lines[i + 1][0], k) + "px";
    line.style.width = span * mix(lines[i][1], lines[i + 1][1], k) + "px";
}
onScrollRate(draw);

document.querySelectorAll("[data-go]").forEach(button =>
    button.addEventListener("click", () => scrollToRate(button.dataset.go / LAST)));

function onReturn() {
    scrollToRate(0, 2600);
    document.getElementById("to-logo").textContent = "한 번 더 해보실래요?";
}
logo.addEventListener("click", onReturn);
document.getElementById("to-top").addEventListener("click", onReturn);
