import { CONTACT_EMAIL, BOOK_LINKS, PHONE_APPS } from '../constants.js?v=20261213.1';
import { t } from './i18n.js?v=20261213.1';

let contentInitialized = false;
let phoneClockObserved = false;

function calculateAge() {
    const birthDate = new Date(1992, 9, 20); // October 20, 1992 (month is 0-indexed)
    const today = new Date();

    let years = today.getFullYear() - birthDate.getFullYear();

    // Calculate the current year's birthday
    const thisYearBirthday = new Date(today.getFullYear(), 9, 20);

    // If birthday hasn't occurred this year, subtract one year
    if (today < thisYearBirthday) {
        years--;
    }

    // Calculate days since last birthday
    const lastBirthday = today < thisYearBirthday
        ? new Date(today.getFullYear() - 1, 9, 20)
        : thisYearBirthday;

    const daysSinceBirthday = Math.floor((today - lastBirthday) / (1000 * 60 * 60 * 24));

    // Calculate percentage of year passed (0-9)
    const yearProgress = Math.floor((daysSinceBirthday / 365) * 10);

    // Cap at 9 to keep single digit
    const decimal = Math.min(yearProgress, 9);

    return `v${years}.${decimal}`;
}

function calculateExperienceYears() {
    const startDate = new Date(2017, 4, 1); // May 1, 2017
    const today = new Date();

    let years = today.getFullYear() - startDate.getFullYear();
    const hasHadAnniversaryThisYear = (
        today.getMonth() > startDate.getMonth() ||
        (today.getMonth() === startDate.getMonth() && today.getDate() >= startDate.getDate())
    );

    if (!hasHadAnniversaryThisYear) {
        years--;
    }

    return years;
}

function renderAllSections() {
    const scroller = document.getElementById('terminal-content');
    const savedScroll = scroller ? scroller.scrollTop : 0;

    loadHomeSection();
    loadAboutSection();
    loadProjectsSection();
    loadTechnologiesSection();
    loadRoomFocus();

    if (scroller) scroller.scrollTop = savedScroll;
}

export function initContent() {
    renderAllSections();
    if (!contentInitialized) {
        contentInitialized = true;
        window.addEventListener('lang-changed', renderAllSections);
    }
}

// The 3D room's close-ups. The books on the shelf are links; the same links
// are listed here so they can be reached without pressing a book.
function loadRoomFocus() {
    const books = document.getElementById('focus-books');
    if (books)
        books.innerHTML = BOOK_LINKS.map(
            ({ title, url }) => `<a href="${url}"${url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener noreferrer"'}>${title}</a>`
        ).join('');
    loadPhoneHome();
}

const APP_ICONS = {
    instagram: `<defs><radialGradient id="app-instagram" cx="30%" cy="107%" r="150%"><stop offset="0.05" stop-color="#fdf497"/><stop offset="0.45" stop-color="#fd5949"/><stop offset="0.6" stop-color="#d6249f"/><stop offset="0.9" stop-color="#285aeb"/></radialGradient></defs><rect width="56" height="56" rx="14" fill="url(#app-instagram)"/><rect x="14" y="14" width="28" height="28" rx="8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="28" cy="28" r="6.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="36" cy="20" r="1.8" fill="#fff"/>`,
    threads: `<rect width="56" height="56" rx="14" fill="#0a0a0a"/><text x="28" y="38" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">@</text>`,
    naverblog: `<rect width="56" height="56" rx="14" fill="#03c75a"/><path d="M13 14h30a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H32l-4 5-4-5H13a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" fill="#fff"/><text x="28" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#03c75a">blog</text>`
};

function updatePhoneClock() {
    const phone = document.getElementById('focus-phone');
    if (!phone) return;
    const now = getKstTime();
    phone.querySelectorAll('.phone-time').forEach((el) => (el.textContent = now));
}

// The home screen of the phone on the desk: the clock in Suwon and the apps.
function loadPhoneHome() {
    const phone = document.getElementById('focus-phone');
    if (!phone) return;
    phone.innerHTML = `
        <div class="phone-status"><span class="phone-time"></span><i class="phone-lens"></i><span class="phone-battery"><i></i></span></div>
        <div class="phone-clock"><span class="phone-time"></span><small>${t('room.phoneCity')}</small></div>
        <nav class="phone-apps" aria-label="${t('room.phoneAppsAria')}">${PHONE_APPS.map(
            ({ icon, title, url }) => `<a href="${url}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 56 56" aria-hidden="true">${APP_ICONS[icon]}</svg><span>${title}</span></a>`
        ).join('')}</nav>
        <i class="phone-bar"></i>`;
    updatePhoneClock();
    // The screen wakes when the camera comes up to it.
    if (!phoneClockObserved) {
        phoneClockObserved = true;
        new MutationObserver(() => document.documentElement.dataset.roomFocus === 'phone' && updatePhoneClock()).observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-room-focus']
        });
    }
}

function getKstTime() {
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Seoul',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date());
    } catch (error) {
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
        const kstTime = new Date(utcTime + (9 * 60 * 60 * 1000));
        const hours = String(kstTime.getHours()).padStart(2, '0');
        const minutes = String(kstTime.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }
}

function getContactInfoMarkup() {
    const kstTime = getKstTime();

    return `
        <div id="home-contact" class="contact-info home-contact">
            <h3>${t('contact.heading')}</h3>
            <p>> ${t('contact.email')}:    <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
            <p>> ${t('contact.linkedin')}: <a href="https://linkedin.com/in/jujinkim" target="_blank">linkedin.com/in/jujinkim</a></p>
            <p>> ${t('contact.github')}:   <a href="https://github.com/jujinkim" target="_blank">github.com/jujinkim</a></p>
            <p>> ${t('contact.website')}:  <a href="https://jujin.kim" target="_blank">jujin.kim</a></p>
            <p>> ${t('contact.blog')}:     <a href="https://jujin.dev" target="_blank">jujin.dev</a></p>
            <br>
            <h3>${t('contact.locationHeading')}</h3>
            <p>> ${t('contact.cityLabel')}: ${t('contact.cityValue')}</p>
            <p>> ${t('contact.timeLabel')}: ${kstTime}</p>
            <p>> ${t('contact.waiting')}</p>
        </div>
    `;
}

function loadHomeSection() {
    const homeSection = document.querySelector('#home .section-content');
    const existingProfile = homeSection.querySelector('#profile-picture .original-profile');
    homeSection.innerHTML = `
        <div class="profile-header-container">
            <div id="profile-picture"></div>
            <div class="profile-meta">
                <h2>${t('home.name')}</h2>
                <p class="subtitle">${t('home.subtitle', { age: calculateAge() })}</p>
                <div class="role-tags">
                    <span class="role-tag"><span class="spark">✦</span>${t('home.tag1')}</span>
                    <span class="role-tag"><span class="spark">✦</span>${t('home.tag2')}</span>
                </div>
            </div>
        </div>
        <div class="home-content" style="width: 100%;">
            <div class="callout" style="margin: 12px 0 18px 0;">
                <p style="margin: 0; line-height: 1.6;">${t('home.introBefore')}<strong>${t('home.introName')}</strong>${t('home.introMiddle')}<a class="ping-link" href="mailto:${CONTACT_EMAIL}">${t('home.introPing')}</a>${t('home.introAfter')}</p>
            </div>
            ${getContactInfoMarkup()}
        </div>
    `;
    if (existingProfile) {
        homeSection.querySelector('#profile-picture')?.appendChild(existingProfile);
    }
}

function loadAboutSection() {
    const aboutSection = document.querySelector('#about .section-content');
    const years = calculateExperienceYears();
    aboutSection.innerHTML = `
        <h3>${t('about.heading')}</h3>
        <p>> ${t('about.hello')}</p>
        <p>> ${t('about.role')}</p>
        <p>> ${t('about.based')}</p>
        <br>
        <p>  • ${t('about.expAndroid', { years })}</p>
        <p>  • ${t('about.expMashup')}</p>
        <p>  • ${t('about.expMsp')}</p>
        <p>  • ${t('about.expDegree')}</p>
        <p>  • ${t('about.expSchool')}</p>
        <br>
        <h3>${t('career.heading')}</h3>
        <div class="career-entry">
            <p>> [${t('career.samsungPeriod')}] ${t('career.samsungName')}</p>
            <p>  └─ ${t('career.samsungRole')}</p>
            <p>  └─ ${t('career.samsungTech')}</p>
        </div>
        <br>
        <div class="career-entry">
            <p>> [${t('career.nsuPeriod')}] ${t('career.nsuName')}</p>
            <p>  └─ ${t('career.nsuRole')}</p>
            <p>  └─ ${t('career.nsuTech')}</p>
        </div>
        <br>
        <div class="career-entry">
            <p>> [${t('career.mspPeriod')}] ${t('career.mspName')}</p>
            <p>  └─ ${t('career.mspRole')}</p>
            <p>  └─ ${t('career.mspCommunity')}</p>
        </div>
        <br>
        <div class="career-entry">
            <p>> [${t('career.freelancePeriod')}] ${t('career.freelanceName')}</p>
            <p>  └─ ${t('career.freelanceRole')}</p>
            <p>  └─ ${t('career.freelanceTech')}</p>
        </div>
    `;
}

function loadProjectsSection() {
    const projectsSection = document.querySelector('#projects .section-content');
    const years = calculateExperienceYears();
    projectsSection.innerHTML = `
        <h3>${t('projects.proHeading')}</h3>
        <div class="project">
            <p>[${t('projects.weatherPeriod')}] <strong>Samsung Weather Client</strong></p>
            <p>    ${t('projects.weatherDesc')}</p>
            <p>    ${t('projects.weatherScale')}</p>
            <p>    ${t('projects.weatherTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[${t('projects.storePeriod')}] <strong>Samsung Galaxy Store</strong></p>
            <p>    ${t('projects.storeDesc')}</p>
            <p>    ${t('projects.storeTech')}</p>
        </div>
        <br>
        <h3>${t('projects.personalHeading')}</h3>
        <p class="terminal-muted">  ${t('projects.vibeLegend')}</p>
        <br>
        <div class="project">
            <p>[2026] <strong>✨ DaGaLi</strong></p>
            <p>      ${t('projects.dagaliSummary')}</p>
            <p class="terminal-muted">      ${t('projects.dagaliDetail')}</p>
            <p>      <a href="https://ddal.ggak.life" target="_blank">→ ddal.ggak.life</a></p>
            <p>      <a href="https://play.google.com/store/apps/details?id=kim.jujin.dglc" target="_blank">→ ${t('projects.playStore')}</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2026] <strong>✨ Tempad</strong></p>
            <p>      ${t('projects.tempadSummary')}</p>
            <p class="terminal-muted">      ${t('projects.tempadDetail')}</p>
            <p>      <a href="https://play.google.com/store/apps/details?id=kim.jujin.tempad" target="_blank">→ ${t('projects.playStore')}</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2026] <strong>✨ Goksorry.com</strong></p>
            <p>      ${t('projects.goksorrySummary')}</p>
            <p class="terminal-muted">      ${t('projects.goksorryDetail')}</p>
            <p>      <a href="https://goksorry.com" target="_blank">→ goksorry.com</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2026] <strong>✨ CrypticWiki Network</strong></p>
            <p>      ${t('projects.crypticSummary')}</p>
            <p class="terminal-muted">      ${t('projects.crypticDetail')}</p>
            <p>      <a href="https://crypticwiki.net" target="_blank">→ crypticwiki.net</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2021] <strong>Frequaw</strong></p>
            <p>      ${t('projects.frequawSummary')}</p>
            <p class="terminal-muted">      ${t('projects.frequawDetail')}</p>
            <p>      <a href="https://play.google.com/store/apps/details?id=kim.jujin.frequaw" target="_blank">→ ${t('projects.playStoreVibe')}</a></p>
            <p>      <a href="https://play.google.com/store/apps/details?id=com.jujinkim.frequaw" target="_blank">→ ${t('projects.playStoreLegacy')}</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2020] <strong>Turnipism</strong></p>
            <p>      ${t('projects.turnipSummary')}</p>
            <p class="terminal-muted">      ${t('projects.turnipDetail')}</p>
            <p>      <a href="https://play.google.com/store/apps/details?id=com.jujinkim.acturnip" target="_blank">→ ${t('projects.playStore')}</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2018] <strong>WeatherBear</strong></p>
            <p>      ${t('projects.weatherBearSummary')}</p>
            <p class="terminal-muted">      ${t('projects.weatherBearDetail')}</p>
            <p class="terminal-muted">      ${t('projects.weatherBearTeam')}</p>
            <p>      <a href="https://play.google.com/store/apps/details?id=com.mashupgroup.weatherbear" target="_blank">→ ${t('projects.playStore')}</a></p>
        </div>
        <br>
        <div class="project">
            <p>[2016] <strong>${t('projects.luciTitle')}</strong></p>
            <p>      ${t('projects.luciSummary')}</p>
            <p>      ${t('projects.luciDetail')}</p>
            <p>      ${t('projects.luciTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[2016] <strong>${t('projects.aiGameTitle')}</strong></p>
            <p>      ${t('projects.aiGameSummary')}</p>
            <p class="terminal-muted">      ${t('projects.aiGameDetail')}</p>
            <p>      <a href="https://youtu.be/yISf3vsUQpc" target="_blank">→ ${t('projects.watchYoutube')}</a></p>
            <p>      ${t('projects.aiGameTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[2016] <strong>${t('projects.vrGameTitle')}</strong></p>
            <p>      ${t('projects.vrGameSummary')}</p>
            <p>      ${t('projects.vrGameTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[2015] <strong>${t('projects.billiardsTitle')}</strong></p>
            <p>      ${t('projects.billiardsSummary')}</p>
            <p class="terminal-muted">      ${t('projects.billiardsDetail')}</p>
            <p>      <a href="https://youtu.be/DUXIdIJ6ylM" target="_blank">→ ${t('projects.watchYoutube')}</a></p>
            <p>      ${t('projects.billiardsTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[2015] <strong>${t('projects.arKidsTitle')}</strong></p>
            <p>      ${t('projects.arKidsSummary')}</p>
            <p>      ${t('projects.arKidsTech')}</p>
        </div>
        <br>
        <div class="project">
            <p>[2012] <strong>${t('projects.gameBotTitle')}</strong></p>
            <p>      ${t('projects.gameBotSummary')}</p>
            <p class="terminal-muted">      ${t('projects.gameBotDetail')}</p>
            <p>      ${t('projects.gameBotTech')}</p>
        </div>
        <br>
        <div class="tech-category">
            <h3>${t('skills.primaryHeading')}</h3>
            <p>• <strong>${t('skills.androidTitle')}</strong></p>
            <p class="terminal-muted">  ${t('skills.androidDesc', { years })}</p>
            <p>• <strong>${t('skills.kotlinTitle')}</strong></p>
            <p class="terminal-muted">  ${t('skills.kotlinDesc')}</p>
            <p>• <strong>${t('skills.javaTitle')}</strong></p>
            <p class="terminal-muted">  ${t('skills.javaDesc')}</p>
        </div>
        <br>
        <div class="tech-category">
            <h3>${t('skills.additionalHeading')}</h3>
            <p>• <strong>${t('skills.aiAssistTitle')}</strong></p>
            <p class="terminal-muted">  ${t('skills.aiAssistDesc')}</p>
            <p>• <strong>${t('skills.mlTitle')}</strong></p>
            <p class="terminal-muted">  ${t('skills.mlDesc')}</p>
        </div>
    `;
}

function loadTechnologiesSection() {
    const techSection = document.querySelector('#technologies .section-content');
    techSection.innerHTML = `
        <div class="tech-grid">
            <div class="tech-category">
                <h3>${t('tech.areasHeading')}</h3>
                <p>• <strong>${t('tech.mobileTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.mobileDesc')}</p>
                <p>• <strong>${t('tech.gameTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.gameDesc')}</p>
                <p>• <strong>${t('tech.aiTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.aiDesc')}</p>
            </div>
            <br>
            <div class="tech-category">
                <h3>${t('tech.achievementsHeading')}</h3>
                <p>• <strong>${t('tech.hackathonTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.hackathonDesc')}</p>
                <p>• <strong>${t('tech.mashupTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.mashupDesc')}</p>
                <p>  <a href="https://mash-up.kr" target="_blank">→ mash-up.kr</a></p>
                <p>• <strong>${t('tech.nexonTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.nexonDesc')}</p>
                <p>• <strong>${t('tech.mspTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.mspDesc')}</p>
            </div>
            <br>
            <div class="tech-category">
                <h3>${t('tech.certificationsHeading')}</h3>
                <p>• <strong>${t('tech.samsungCertTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.samsungCertDesc')}</p>
                <p>• <strong>${t('tech.externalCertTitle')}</strong></p>
                <p class="terminal-muted">  ${t('tech.externalCertDesc')}</p>
            </div>
        </div>
    `;
}
