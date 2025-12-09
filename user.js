/* Canvas & Snow Logic */
const canvas = document.getElementById('snowCanvas');
const ctx = canvas.getContext('2d');

let width, height;
let snowflakes = [];

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

class Snowflake {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * -height;
        this.vy = 1 + Math.random() * 2;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.size = 1 + Math.random() * 2;
        this.opacity = 0.5 + Math.random() * 0.5;
    }
    update() {
        this.y += this.vy;
        this.x += this.vx;
        if (this.y > height) this.reset();
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

function initSnow() {
    resize();
    snowflakes = [];
    for (let i = 0; i < 100; i++) snowflakes.push(new Snowflake());
    animateSnow();
}

function animateSnow() {
    ctx.clearRect(0, 0, width, height);
    snowflakes.forEach(f => { f.update(); f.draw(); });
    requestAnimationFrame(animateSnow);
}
window.addEventListener('resize', resize);
initSnow();

/* User App Logic */
/* User App Logic */
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const loginView = document.getElementById('login-view');
const revealView = document.getElementById('reveal-view');
const loginError = document.getElementById('loginError');
const welcomeMsg = document.getElementById('welcomeMsg');
const cardContainer = document.getElementById('cardContainer');

let currentUser = null;
let currentData = null; // Store loaded data

async function fetchData() {
    try {
        const response = await fetch('data.json?t=' + new Date().getTime());
        if (!response.ok) throw new Error('Veri okunamadı');
        return await response.json();
    } catch (e) {
        console.error(e);
        return null;
    }
}

async function login() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    // Fetch fresh data
    const db = await fetchData();
    currentData = db;

    if (!db || !db.users) {
        alert('Sistemde veri yok veya okunamadı. Lütfen admin ile iletişime geçin.');
        return;
    }

    const user = db.users.find(u => u.username === username && u.password === password);

    if (user) {
        currentUser = user;
        // Check if draw is made
        if (!db.isDrawn) {
            alert('Henüz çekiliş yapılmadı! Lütfen adminin çekilişi başlatmasını bekleyin.');
            return;
        }

        // Success
        loginError.style.display = 'none';
        showRevealView(db);
    } else {
        loginError.style.display = 'block';
    }
}

function showRevealView(db) {
    loginView.classList.remove('active');
    setTimeout(() => {
        loginView.style.display = 'none';
        revealView.style.display = 'block';
        setTimeout(() => revealView.classList.add('active'), 50);

        // Setup Card
        welcomeMsg.innerText = `Hoşgeldin, ${currentUser.emoji} ${currentUser.name}!`;
        document.getElementById('welcome-message').style.display = 'none'; // Hide message
        renderCard(db);
    }, 500);
}

function renderCard(db) {
    const matchName = db.matches[currentUser.username];
    // Find emoji for match
    const matchUser = db.users.find(u => u.name === matchName);
    const matchEmoji = matchUser ? matchUser.emoji : '🎁';

    cardContainer.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'reveal-card';
    card.innerHTML = `
        <h3>Hediye alacağın şanslı kişi:</h3>
        <p class="instruction">Öğrenmek için tıkla... 🤫</p>
        <div class="result" id="resultText">???</div>
    `;

    card.onclick = () => revealMyMatch(card, matchName, matchEmoji);
    cardContainer.appendChild(card);
}

function revealMyMatch(cardElement, matchName, matchEmoji) {
    if (cardElement.classList.contains('revealing') || cardElement.classList.contains('revealed')) return;

    cardElement.classList.add('revealing');
    const resultElement = cardElement.querySelector('.result');
    const instruction = cardElement.querySelector('.instruction');
    // iterate over currentData which is already loaded
    const db = currentData;

    instruction.style.display = 'none';
    resultElement.style.display = 'block';

    // Suspense
    let iterations = 0;
    const maxIterations = 20;
    // Get random names for pool, excluding current user's name
    const pool = db ? db.users.map(u => u.name).filter(name => name !== currentUser.name) : ['???'];

    const interval = setInterval(() => {
        const randomName = pool[Math.floor(Math.random() * pool.length)];
        resultElement.innerText = `🎲 ${randomName}`;
        iterations++;

        if (iterations >= maxIterations) {
            clearInterval(interval);
            resultElement.innerText = `${matchEmoji} ${matchName}`;
            cardElement.classList.add('revealed');
            cardElement.classList.remove('revealing');
        }
    }, 100);
}

function logout() {
    revealView.classList.remove('active');
    setTimeout(() => {
        revealView.style.display = 'none';
        loginView.style.display = 'block';
        setTimeout(() => loginView.classList.add('active'), 50);

        usernameInput.value = '';
        passwordInput.value = '';
        currentUser = null;
        currentData = null;
        document.getElementById('welcome-message').style.display = 'block'; // Show message again
    }, 500);
}
