const promo = document.querySelector('.promo');
const promoTrack = document.querySelector('.promo__track');
const promoSlides = Array.from(document.querySelectorAll('.promo-card'));
const promoPrev = document.querySelector('.promo__arrow--prev');
const promoNext = document.querySelector('.promo__arrow--next');
const promoDots = document.querySelector('.promo__dots');
const promoProgress = document.querySelector('.promo__progress-bar');

let promoIndex = 0;
let promoTimer = null;
let promoProgressTimer = null;
let touchStartX = 0;
const promoDelay = 5000;

function renderPromoDots() {
    if (!promoDots) {
        return;
    }

    promoDots.innerHTML = '';

    promoSlides.forEach((_, index) => {
        const dot = document.createElement('button');
        dot.className = 'promo__dot';
        dot.type = 'button';
        dot.setAttribute('aria-label', `Акція ${index + 1}`);
        dot.addEventListener('click', () => {
            goToPromo(index);
        });
        promoDots.append(dot);
    });
}

function updatePromo() {
    if (!promoTrack || !promoSlides.length) {
        return;
    }

    promoTrack.style.transform = `translateX(-${promoIndex * 100}%)`;

    promoSlides.forEach((slide, index) => {
        slide.classList.toggle('show', index === promoIndex);
    });

    document.querySelectorAll('.promo__dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === promoIndex);
    });
}

function resetPromoProgress() {
    if (!promoProgress) {
        return;
    }

    clearInterval(promoProgressTimer);
    let value = 0;
    promoProgress.style.width = '0%';

    promoProgressTimer = setInterval(() => {
        value += 100 / (promoDelay / 100);
        promoProgress.style.width = `${Math.min(value, 100)}%`;

        if (value >= 100) {
            clearInterval(promoProgressTimer);
        }
    }, 100);
}

function startPromoAuto() {
    stopPromoAuto();
    resetPromoProgress();

    promoTimer = setInterval(() => {
        movePromo(1);
    }, promoDelay);
}

function stopPromoAuto() {
    clearInterval(promoTimer);
    clearInterval(promoProgressTimer);
}

function goToPromo(index) {
    promoIndex = (index + promoSlides.length) % promoSlides.length;
    updatePromo();
    startPromoAuto();
}

function movePromo(direction) {
    goToPromo(promoIndex + direction);
}

if (promo && promoTrack && promoSlides.length) {
    renderPromoDots();
    updatePromo();
    startPromoAuto();

    promoPrev?.addEventListener('click', () => movePromo(-1));
    promoNext?.addEventListener('click', () => movePromo(1));

    promo.addEventListener('mouseenter', stopPromoAuto);
    promo.addEventListener('mouseleave', startPromoAuto);

    promo.addEventListener('touchstart', (event) => {
        touchStartX = event.touches[0].clientX;
    }, { passive: true });

    promo.addEventListener('touchend', (event) => {
        const touchEndX = event.changedTouches[0].clientX;
        const delta = touchStartX - touchEndX;

        if (Math.abs(delta) > 50) {
            movePromo(delta > 0 ? 1 : -1);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (!promo.matches(':hover')) {
            return;
        }

        if (event.key === 'ArrowRight') {
            movePromo(1);
        }

        if (event.key === 'ArrowLeft') {
            movePromo(-1);
        }
    });
}

const revealItems = document.querySelectorAll(
    '.catalog__container, .car-card, .services__container, .service-card, .promo__container, .why__container, .footer__container'
);

if ('IntersectionObserver' in window) {
    revealItems.forEach(item => item.classList.add('reveal-target'));

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.14,
        rootMargin: '0px 0px -40px 0px',
    });

    revealItems.forEach(item => revealObserver.observe(item));
} else {
    revealItems.forEach(item => item.classList.add('is-visible'));
}
