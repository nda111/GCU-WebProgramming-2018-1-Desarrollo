// 목록과 내용: 전체 스크롤을 항목 수만큼 나눠 고르고, 누르면 그 위치로 스크롤한다
const picks = [...document.querySelectorAll(".pick")];
const panels = [...document.querySelectorAll(".panel")];
const END = picks.length - 1;
let current = -1;

function show(i) {
    if (i === current) return;
    current = i;
    picks.forEach((pick, k) => pick.setAttribute("aria-current", k === i));
    panels.forEach((panel, k) => panel.classList.toggle("on", k === i));
}
onScrollRate(p => show(Math.round(p * END)));
// 멀리 이동할 때 중간 항목이 전부 스쳐 가지 않도록 바로 옮긴다
const go = i => { scrollTo(0, i / END * maxScroll()); show(i); };
picks.forEach((pick, i) => pick.addEventListener("click", () => go(i)));

// 갤러리: 4초마다 다음 사진. 사용자가 조작하면 잠시 멈춘다.
if (document.body.dataset.autoplay) {
    let touched = -Infinity;
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
        addEventListener(type, () => touched = performance.now(), { passive: true });
    setInterval(() => {
        if (document.hidden || calm.matches || performance.now() - touched < 8000) return;
        go((current + 1) % picks.length);
    }, 4000);
}
