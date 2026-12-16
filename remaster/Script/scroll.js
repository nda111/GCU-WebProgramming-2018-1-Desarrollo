// 스크롤 위치를 0(맨 위)에서 1(최대 스크롤)까지의 값으로 다룬다.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
const getScroll = () => clamp(scrollY / maxScroll());

const touch = matchMedia("(pointer: coarse)");

// p 위치까지 ms 동안 천천히 스크롤한다. 사용자가 움직이면 멈춘다.
let gliding = 0;
for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
    addEventListener(type, () => cancelAnimationFrame(gliding), { passive: true });

function scrollToRate(p, ms = 1800) {
    cancelAnimationFrame(gliding);
    if (calm.matches) return scrollTo(0, p * maxScroll());

    if (touch.matches) ms *= .55;
    const from = getScroll(), begin = performance.now();
    gliding = requestAnimationFrame(function step(time) {
        const k = clamp((time - begin) / ms);
        scrollTo(0, (from + (p - from) * smooth(k)) * maxScroll());
        if (k < 1) gliding = requestAnimationFrame(step);
    });
}

// draw(p)를 스크롤에 맞춰 부른다. 값은 목표 위치를 부드럽게 따라간다.
function onScrollRate(draw) {
    const meter = document.getElementById("meter");
    const conf = document.getElementById("conf");
    let now = getScroll(), running = false, last = 0;

    function paint() {
        if (meter) {
            meter.style.setProperty("--p", now);
            conf.textContent = (now * 100).toFixed(3) + "%";
        }
        draw(now);
    }
    function tick(time) {
        const goal = getScroll();
        const dt = Math.min(50, time - last);
        last = time;
        now += (goal - now) * (calm.matches ? 1 : 1 - Math.exp(-dt / 90));
        if (Math.abs(goal - now) < 0.00005) now = goal;
        paint();
        running = now !== goal;
        if (running) requestAnimationFrame(tick);
    }
    function wake() {
        if (running) return;
        running = true;
        last = performance.now() - 16;
        requestAnimationFrame(tick);
    }
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", () => { paint(); wake(); });
    // 뒤로 가기로 돌아오면 복원된 위치에서 바로 시작한다
    addEventListener("pageshow", () => { now = getScroll(); paint(); wake(); });
    paint();
}
