// 페이지 전환: 누른 원이 커져 화면을 채우고, 돌아오면 그 원으로 다시 줄어든다.
// 첫 화면이 그려지기 전에 덮어야 하므로 <head>에서 불러온다.
(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const EASE = "cubic-bezier(.65, 0, .25, 1)";
    const KEY = "desarrollo-veil";

    const veil = document.createElement("div");
    veil.id = "veil";
    root.append(veil);

    // 덮는 색 위에도 같은 자리에 언어 버튼 글자를 둔다. 덮개와 함께 잘리고 흐려지므로
    // 어느 순간에도 아래 페이지의 글자와 색이 자연스럽게 이어진다.
    const copy = document.createElement("div");
    copy.className = "lang-copy";
    copy.setAttribute("aria-hidden", "true");
    copy.append(document.querySelector("#lang svg").cloneNode(true));
    copy.querySelectorAll("mask").forEach(mask => mask.remove()); // 마스크는 원래 버튼의 것을 함께 쓴다
    veil.append(copy);

    const cover = color => {
        veil.getAnimations().forEach(a => a.cancel());
        veil.style.background = color;
        veil.style.display = "block";
        // 덮는 색의 밝기에 따라 글자를 남색이나 흰색으로
        const [r, g, b] = getComputedStyle(veil).backgroundColor.match(/[\d.]+/g).map(Number);
        veil.style.setProperty("--on-veil", r * .299 + g * .587 + b * .114 > 130 ? "var(--navy)" : "#fff");
    };
    const uncover = () => {
        veil.getAnimations().forEach(a => a.cancel());
        veil.style.display = "none";
    };
    const play = (frames, duration) =>
        veil.animate(frames, { duration, easing: EASE, fill: "forwards" }).finished.catch(() => {});
    const fadeOut = () => play([{ opacity: 1 }, { opacity: 0 }], 550).then(uncover);

    // 원의 위치에서 화면 전체를 덮는 크기까지의 두 모양
    function shapes(ball) {
        const box = ball.getBoundingClientRect();
        const x = box.left + box.width / 2, y = box.top + box.height / 2;
        const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        return [`circle(${box.width / 2}px at ${x}px ${y}px)`, `circle(${far + 2}px at ${x}px ${y}px)`];
    }
    const isBall = a => a.matches(".item") && a.target !== "_blank";
    const nextFrames = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));

    // 화면을 덮은 채 첫 화면에 돌아왔을 때: 눌렀던 원으로 줄어든다
    async function shrinkTo(href) {
        await nextFrames();
        const ball = [...document.querySelectorAll(".item")].find(a => isBall(a) && a.href === href);
        if (!ball || getComputedStyle(ball).visibility === "hidden") return fadeOut();
        const [small, large] = shapes(ball);
        await play([
            { clipPath: large, opacity: 1 },
            { clipPath: small, opacity: 1, offset: .85 },
            { clipPath: small, opacity: 0 }
        ], 750);
        uncover();
    }

    // 앞 페이지가 남긴 색으로 시작한다
    let left = null;
    try {
        left = JSON.parse(sessionStorage.getItem(KEY));
        sessionStorage.removeItem(KEY);
    } catch { }
    if (left && Date.now() - left.time < 8000 && !still.matches) {
        cover(left.color);
        addEventListener("pageshow", () => left.back ? shrinkTo(left.href) : nextFrames().then(fadeOut), { once: true });
    }
    let color = left?.color;

    // 브라우저가 멈춰 둔 페이지를 되살린 경우에는 덮인 상태로 돌아온다
    let opened = null;
    addEventListener("pageshow", event => {
        if (!event.persisted || veil.style.display !== "block") return;
        try { sessionStorage.removeItem(KEY); } catch { }
        if (opened) shrinkTo(opened);
        else fadeOut();
        opened = null;
    });

    const remember = data => {
        try { sessionStorage.setItem(KEY, JSON.stringify({ ...data, time: Date.now() })); } catch { }
    };

    let leaving = false;
    addEventListener("pagehide", () => leaving = false);

    document.addEventListener("click", async event => {
        const link = event.target.closest("a");
        if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const back = link.id === "back";
        if (!back && !isBall(link)) return;

        event.preventDefault();
        if (leaving) return;
        leaving = true;

        if (!still.matches) {
            if (back) {
                cover(color || getComputedStyle(document.body).getPropertyValue("--accent"));
                await play([{ opacity: 0 }, { opacity: 1 }], 320);
                remember({ back, color: veil.style.background, href: location.href });
            } else {
                const [small, large] = shapes(link);
                cover(getComputedStyle(link).getPropertyValue("--c"));
                opened = link.href;
                await play([
                    { clipPath: small, opacity: 0 },
                    { clipPath: small, opacity: 1, offset: .15 },
                    { clipPath: large, opacity: 1 }
                ], 700);
                remember({ color: veil.style.background });
            }
        }

        // 첫 화면에서 들어왔다면 보던 스크롤 위치로 되돌아간다
        const home = new URL("./", location.href).href;
        const from = document.referrer.split(/[?#]/)[0];
        if (back && (from === home || from === home + "index.html")) history.back();
        else location.href = link.href;
    });
})();
