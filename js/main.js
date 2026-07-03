const heroTitleLines = Array.from(document.querySelectorAll('.hero__title-line'));

function typeHeroTitle(lines, lineIndex = 0) {
    const currentLine = lines[lineIndex];

    if (!currentLine) {
        const lastLine = lines[lines.length - 1];
        lastLine?.classList.add('is-typed-last');
        return;
    }

    const text = currentLine.dataset.text || currentLine.textContent.trim();
    currentLine.dataset.text = text;
    currentLine.textContent = '';
    currentLine.classList.add('is-typing');

    let charIndex = 0;

    const typingTimer = setInterval(() => {
        currentLine.textContent += text[charIndex];
        charIndex++;

        if (charIndex >= text.length) {
            clearInterval(typingTimer);
            currentLine.classList.remove('is-typing');

            setTimeout(() => {
                typeHeroTitle(lines, lineIndex + 1);
            }, 180);
        }
    }, 58);
}

if (heroTitleLines.length) {
    typeHeroTitle(heroTitleLines);
}

const burger = document.querySelector('.header__burger');
const nav = document.querySelector('.header__nav');

burger.addEventListener('click', () => {
    burger.classList.toggle('active');
    nav.classList.toggle('active');
});
const slides = document.querySelectorAll('.hero__slide');
const dots = document.querySelectorAll('.hero__dot');

let currentSlide = 0;

function showSlide(index) {

    slides.forEach(slide => {
        slide.classList.remove('hero__slide--active');
    });

    dots.forEach(dot => {
        dot.classList.remove('active');
    });

    slides[index].classList.add('hero__slide--active');
    dots[index].classList.add('active');

    currentSlide = index;
}

function nextSlide() {

    currentSlide++;

    if (currentSlide >= slides.length) {
        currentSlide = 0;
    }

    showSlide(currentSlide);
}

dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
        showSlide(index);
    });
});

setInterval(nextSlide, 5000);

const catalogTrack = document.querySelector('.catalog__track');
const catalog = document.querySelector('.catalog');
const catalogCards = Array.from(document.querySelectorAll('.car-card'));
const catalogTabs = document.querySelectorAll('.catalog__tab');
const catalogFilter = document.querySelector('.catalog__filter');
const catalogPrev = document.querySelector('.catalog__arrow--prev');
const catalogNext = document.querySelector('.catalog__arrow--next');
const catalogDots = document.querySelector('.catalog__dots');

let catalogIndex = 0;
let activeCatalogFilter = 'all';

function getFilteredCatalogCards() {
    return catalogCards.filter(card => {
        if (activeCatalogFilter === 'all') {
            return true;
        }

        return card.dataset.category.split(' ').includes(activeCatalogFilter);
    });
}

function getVisibleCatalogCards() {
    if (window.innerWidth <= 560) {
        return 1;
    }

    if (window.innerWidth <= 1024) {
        return 2;
    }

    return catalogCards.length;
}

function getCatalogStep() {
    const visibleCards = getFilteredCatalogCards();

    if (!visibleCards.length) {
        return 0;
    }

    const card = visibleCards[0];
    const styles = window.getComputedStyle(catalogTrack);
    const gap = parseFloat(styles.columnGap || styles.gap) || 0;

    return card.getBoundingClientRect().width + gap;
}

function getMaxCatalogIndex() {
    return Math.max(getFilteredCatalogCards().length - getVisibleCatalogCards(), 0);
}

function renderCatalogDots() {
    if (!catalogDots) {
        return;
    }

    const dotsCount = getMaxCatalogIndex() + 1;
    catalogDots.innerHTML = '';

    if (window.innerWidth > 1024 || dotsCount <= 1) {
        return;
    }

    for (let i = 0; i < dotsCount; i++) {
        const dot = document.createElement('button');
        dot.className = 'catalog__dot';
        dot.type = 'button';
        dot.setAttribute('aria-label', `Слайд каталогу ${i + 1}`);

        dot.addEventListener('click', () => {
            catalogIndex = i;
            updateCatalogSlider();
        });

        catalogDots.append(dot);
    }
}

function updateCatalogSlider() {
    if (!catalogTrack) {
        return;
    }

    catalogCards.forEach(card => {
        const shouldShow = activeCatalogFilter === 'all'
            || card.dataset.category.split(' ').includes(activeCatalogFilter);

        card.classList.toggle('is-hidden', !shouldShow);
    });

    if (window.innerWidth > 1024) {
        catalogTrack.style.transform = '';
        renderCatalogDots();
        return;
    }

    catalogIndex = Math.min(catalogIndex, getMaxCatalogIndex());
    catalogTrack.style.transform = `translateX(-${catalogIndex * getCatalogStep()}px)`;

    document.querySelectorAll('.catalog__dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === catalogIndex);
    });
}

function moveCatalogSlider(direction) {
    const maxIndex = getMaxCatalogIndex();
    catalogIndex += direction;

    if (catalogIndex < 0) {
        catalogIndex = maxIndex;
    }

    if (catalogIndex > maxIndex) {
        catalogIndex = 0;
    }

    updateCatalogSlider();
}

if (catalogTrack && catalogCards.length) {
    catalogFilter.addEventListener('click', () => {
        const isOpen = catalog.classList.toggle('catalog--filters-open');

        catalogFilter.classList.toggle('active', isOpen);
        catalogFilter.setAttribute('aria-expanded', isOpen.toString());
    });

    catalogTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            activeCatalogFilter = tab.dataset.filter;
            catalogIndex = 0;

            catalogTabs.forEach(item => {
                item.classList.toggle('catalog__tab--active', item === tab);
            });

            catalog.classList.remove('catalog--filters-open');
            catalogFilter.classList.remove('active');
            catalogFilter.setAttribute('aria-expanded', 'false');

            renderCatalogDots();
            updateCatalogSlider();
        });
    });

    catalogPrev.addEventListener('click', () => moveCatalogSlider(-1));
    catalogNext.addEventListener('click', () => moveCatalogSlider(1));

    renderCatalogDots();
    updateCatalogSlider();

    window.addEventListener('resize', () => {
        renderCatalogDots();
        updateCatalogSlider();
    });
}

const servicesTrack = document.querySelector('.services__track');
const serviceCards = Array.from(document.querySelectorAll('.service-card'));
const servicesPrev = document.querySelector('.services__arrow--prev');
const servicesNext = document.querySelector('.services__arrow--next');
const servicesDots = document.querySelector('.services__dots');

let servicesIndex = 0;

function getVisibleServiceCards() {
    if (window.innerWidth <= 560) {
        return 1;
    }

    if (window.innerWidth <= 1024) {
        return 2;
    }

    return serviceCards.length;
}

function getServicesStep() {
    if (!serviceCards.length) {
        return 0;
    }

    const styles = window.getComputedStyle(servicesTrack);
    const gap = parseFloat(styles.columnGap || styles.gap) || 0;

    return serviceCards[0].getBoundingClientRect().width + gap;
}

function getMaxServicesIndex() {
    return Math.max(serviceCards.length - getVisibleServiceCards(), 0);
}

function renderServicesDots() {
    if (!servicesDots) {
        return;
    }

    const dotsCount = getMaxServicesIndex() + 1;
    servicesDots.innerHTML = '';

    if (window.innerWidth > 1024 || dotsCount <= 1) {
        return;
    }

    for (let i = 0; i < dotsCount; i++) {
        const dot = document.createElement('button');
        dot.className = 'services__dot';
        dot.type = 'button';
        dot.setAttribute('aria-label', `Слайд послуг ${i + 1}`);

        dot.addEventListener('click', () => {
            servicesIndex = i;
            updateServicesSlider();
        });

        servicesDots.append(dot);
    }
}

function updateServicesSlider() {
    if (!servicesTrack) {
        return;
    }

    if (window.innerWidth > 1024) {
        servicesTrack.style.transform = '';
        renderServicesDots();
        return;
    }

    servicesIndex = Math.min(servicesIndex, getMaxServicesIndex());
    servicesTrack.style.transform = `translateX(-${servicesIndex * getServicesStep()}px)`;

    document.querySelectorAll('.services__dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === servicesIndex);
    });
}

function moveServicesSlider(direction) {
    const maxIndex = getMaxServicesIndex();
    servicesIndex += direction;

    if (servicesIndex < 0) {
        servicesIndex = maxIndex;
    }

    if (servicesIndex > maxIndex) {
        servicesIndex = 0;
    }

    updateServicesSlider();
}

if (servicesTrack && serviceCards.length) {
    servicesPrev.addEventListener('click', () => moveServicesSlider(-1));
    servicesNext.addEventListener('click', () => moveServicesSlider(1));

    renderServicesDots();
    updateServicesSlider();

    window.addEventListener('resize', () => {
        renderServicesDots();
        updateServicesSlider();
    });
}
