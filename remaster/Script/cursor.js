// 버튼이 움직이면 커서도 버튼 위 같은 비율의 자리에 붙어 함께 간다.
// 웹페이지는 실제 커서를 옮길 수 없으므로, 실제 커서를 숨기고 작은 원을 대신 그린다.
const rider = (() => {
    const root = document.documentElement;
    const button = document.getElementById("next");
    const dot = document.createElement("div");
    dot.id = "dot";
    root.append(dot);

    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    let state = "off";            // off → ride(버튼에 붙음) → return(실제 커서로 돌아감) → off
    let rate = [.5, .5];          // 버튼 안에서의 위치 (0~1)
    let real = [0, 0], at = [0, 0], from = [0, 0], begin = 0;

    function put(x, y) {
        at = [x, y];
        dot.style.transform = `translate(${x}px, ${y}px)`;
    }
    function sync() {
        if (state !== "ride") return;
        const box = button.getBoundingClientRect();
        put(box.left + box.width * rate[0], box.top + box.height * rate[1]);
    }
    function step(time) {
        if (state === "off") return;
        if (state === "ride") sync();
        else {
            const k = clamp((time - begin) / 180);
            put(from[0] + (real[0] - from[0]) * smooth(k), from[1] + (real[1] - from[1]) * smooth(k));
            if (k === 1) {
                state = "off";
                root.classList.remove("cursor-off");
                return;
            }
        }
        requestAnimationFrame(step);
    }
    function release() {
        if (state !== "ride") return;
        state = "return";
        from = at;
        begin = performance.now();
        root.classList.remove("riding");
        button.classList.remove("held");
    }

    addEventListener("pointermove", event => {
        if (state === "ride" && Math.hypot(event.clientX - real[0], event.clientY - real[1]) < 3) return;
        real = [event.clientX, event.clientY];
        release();
    });
    addEventListener("wheel", release, { passive: true });
    addEventListener("keydown", release);
    addEventListener("blur", release);
    addEventListener("resize", release);

    // 붙어 있는 동안의 클릭은 실제 커서 아래가 아니라 버튼을 누른 것으로 본다
    addEventListener("click", event => {
        if (state !== "ride" || !event.isTrusted || !event.detail) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        button.click();
    }, true);

    return {
        sync, // 버튼을 옮긴 바로 그 프레임에 부른다
        start(event) {
            if (state === "ride" || !event.isTrusted || !event.detail || !mouse.matches || calm.matches) return;
            const box = button.getBoundingClientRect();
            real = [event.clientX, event.clientY];
            rate = [clamp((real[0] - box.left) / box.width), clamp((real[1] - box.top) / box.height)];
            put(...real);
            const idle = state === "off";
            state = "ride";
            root.classList.add("cursor-off", "riding");
            button.classList.add("held");
            if (idle) requestAnimationFrame(step);
        }
    };
})();
