// 한/영 전환. 두 언어의 글은 HTML에 함께 있고(lang 속성), <html lang>에 맞는 쪽만 보인다.
// 첫 화면이 그려지기 전에 언어와 버튼이 준비되어야 하므로 <head>에서 불러온다.
(() => {
    const root = document.documentElement;
    const KEY = "desarrollo-lang";

    // 직접 고른 언어가 있으면 그것을, 없으면 브라우저 언어를 따른다
    function preferred() {
        try {
            const chosen = localStorage.getItem(KEY);
            if (chosen === "ko" || chosen === "en") return chosen;
        } catch { }
        return /^ko\b/i.test(navigator.language) ? "ko" : "en";
    }

    // 글자는 글꼴을 기다리지 않도록 도형으로 그린다 (Pretendard Light, SIL OFL)
    const GA = "M24.23 7.37H22.69V28.9H24.23V17.6H27.86V16.28H24.23ZM18.71 9.71H8.85V11.01H17.15C16.76 16.21 13.63 20.63 7.89 23.46L8.75 24.68C15.71 21.24 18.68 15.7 18.71 9.71Z";
    const A = "M23.97 37.5 25.83 32.25H33.17L35.03 37.5H36.86L30.44 19.82H28.56L22.14 37.5ZM26.39 30.71 29.44 22.07H29.56L32.64 30.71Z";
    const MASK = `maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"`;

    const button = document.createElement("button");
    button.id = "lang";
    button.type = "button";
    // 앞 글자의 윤곽(stroke 포함)을 마스크로 써서 뒤 글자를 실제로 잘라낸다
    button.innerHTML = `
        <svg viewBox="3.6 4 34 34" aria-hidden="true">
            <mask id="cut-by-ga" ${MASK}><rect width="48" height="48" fill="#fff"/><path class="cut ga" d="${GA}"/></mask>
            <mask id="cut-by-a" ${MASK}><rect width="48" height="48" fill="#fff"/><path class="cut a" d="${A}" transform="translate(-4 -3.6)"/></mask>
            <g mask="url(#cut-by-a)"><path class="glyph ga" d="${GA}"/></g>
            <g mask="url(#cut-by-ga)"><path class="glyph a" d="${A}" transform="translate(-4 -3.6)"/></g>
        </svg>`;

    function apply(lang) {
        root.lang = lang;
        button.setAttribute("aria-label", lang === "ko" ? "Switch to English" : "한국어로 전환");
        for (const node of document.querySelectorAll("[data-label-en]")) {
            node.dataset.labelKo ??= node.getAttribute("aria-label");
            node.setAttribute("aria-label", lang === "ko" ? node.dataset.labelKo : node.dataset.labelEn);
        }
        document.dispatchEvent(new Event("langchange"));
    }
    // 보이는 글만 제자리에서 cross-fade한다. 나가는 글을 같은 칸에 띄워 들어오는 글과 겹친다.
    // (View Transitions는 모바일 주소창 때문에 화면 아래에 고정된 버튼이 튀어 쓰지 않는다)
    let finish = () => {};
    function crossFade(lang) {
        finish();
        const timing = { duration: 450, easing: "ease" };
        const visible = node => {
            const box = node.getBoundingClientRect();
            return box.width && box.bottom > 0 && box.top < innerHeight;
        };
        const texts = [...document.body.querySelectorAll("[lang]")].filter(node => !node.closest("#next"));
        const leaving = texts.filter(node => node.lang !== lang && visible(node))
            .map(node => ({ node, box: node.getBoundingClientRect() }));
        const pill = document.getElementById("to-original");
        const before = pill?.offsetWidth;

        apply(lang);

        const running = texts.filter(node => node.lang === lang && visible(node))
            .map(node => node.animate([{ opacity: 0 }, { opacity: 1 }], timing));
        for (const { node, box } of leaving) {
            node.style.cssText = `display:block; position:absolute; left:0; top:0; width:${Math.ceil(box.width)}px; pointer-events:none`;
            const now = node.getBoundingClientRect();
            const into = node.parentElement.querySelector(`:scope > [lang="${lang}"]`).getBoundingClientRect();
            const align = getComputedStyle(node.parentElement).textAlign;
            const x = align === "right" ? into.right - box.width : into.left;
            node.style.left = x - now.left + "px";
            node.style.top = into.top + (into.height - box.height) / 2 - now.top + "px";
            running.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: "forwards" }));
        }
        if (pill) running.push(pill.animate([{ width: before + "px" }, { width: pill.offsetWidth + "px" }], timing));

        const end = finish = () => {
            running.forEach(animation => animation.cancel());
            leaving.forEach(({ node }) => node.removeAttribute("style"));
            finish = () => {};
        };
        Promise.all(running.map(animation => animation.finished)).then(end, () => {});
    }

    apply(preferred());
    root.append(button);
    document.addEventListener("DOMContentLoaded", () => apply(root.lang));

    button.addEventListener("click", () => {
        const lang = root.lang === "ko" ? "en" : "ko";
        try { localStorage.setItem(KEY, lang); } catch { }
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (still) apply(lang);
        else crossFade(lang);
    });

    // 뒤로 가기로 되살아난 페이지도 마지막에 고른 언어를 따른다
    addEventListener("pageshow", event => {
        if (!event.persisted || root.lang === preferred()) return;
        root.classList.add("snap"); // 되돌아온 첫 장면부터 바뀐 언어로 보이도록
        apply(preferred());
        getComputedStyle(button.querySelector(".glyph")).fillOpacity;
        requestAnimationFrame(() => root.classList.remove("snap"));
    });
})();
