const slides = [...document.querySelectorAll(".slide")];
const dots = [...document.querySelectorAll(".dot")];
const show = document.querySelector(".slideshow");
let index = 0;

function showSlide(n) {
    index = (n + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("on", i === index));
    dots.forEach((dot, i) => dot.setAttribute("aria-current", i === index));
    new Image().src = slides[(index + 1) % slides.length].src; // 다음 사진을 미리 받는다
}
document.querySelector(".prev").addEventListener("click", () => showSlide(index - 1));
document.querySelector(".next").addEventListener("click", () => showSlide(index + 1));
dots.forEach((dot, i) => dot.addEventListener("click", () => showSlide(i)));
addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showSlide(index - 1);
    if (event.key === "ArrowRight") showSlide(index + 1);
});
let startX = null;
show.addEventListener("touchstart", event => startX = event.touches[0].clientX, { passive: true });
show.addEventListener("touchend", event => {
    const move = event.changedTouches[0].clientX - startX;
    if (Math.abs(move) > 40) showSlide(index + (move < 0 ? 1 : -1));
});
showSlide(0);
