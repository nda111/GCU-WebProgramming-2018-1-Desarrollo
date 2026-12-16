// 로고, 표, 노트북이 전체 스크롤을 셋으로 나눠 차례로 나타난다
const rows = [...document.querySelectorAll("#table tr")];
const laptop = document.getElementById("laptop-icon");
const logo = document.getElementById("logo");

laptop.querySelectorAll("path, line, rect, circle, ellipse, polygon, polyline").forEach(shape => {
    shape.setAttribute("pathLength", 1);
    shape.classList.add("draw");
});

onScrollRate(p => {
    logo.style.setProperty("--a", smooth(p / .25));
    rows.forEach((row, i) => row.style.setProperty("--a", smooth((p - .25 - i * .07) / .14)));
    laptop.style.setProperty("--a", smooth((p - .6) / .4));
});

// 원본처럼 들어오면 끝까지 저절로 스크롤된다. 사용자가 움직이면 멈춘다.
addEventListener("load", () => {
    if (scrollY > 0) return;
    if (calm.matches) return scrollTo(0, maxScroll());

    let stop = false;
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
        addEventListener(type, () => stop = true, { once: true, passive: true });

    const begin = performance.now();
    requestAnimationFrame(function step(time) {
        if (stop) return;
        const k = clamp((time - begin) / 2600);
        scrollTo(0, smooth(k) * maxScroll());
        if (k < 1) requestAnimationFrame(step);
    });
});
