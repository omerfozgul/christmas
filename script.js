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
        this.y = Math.random() * -height; // Start above screen
        this.vy = 1 + Math.random() * 2;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.size = 1 + Math.random() * 2;
        this.opacity = 0.5 + Math.random() * 0.5;
    }

    update() {
        this.y += this.vy;
        this.x += this.vx;

        if (this.y > height) {
            this.reset();
        }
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
    for (let i = 0; i < 100; i++) {
        snowflakes.push(new Snowflake());
    }
    animateSnow();
}

function animateSnow() {
    ctx.clearRect(0, 0, width, height);
    snowflakes.forEach(f => {
        f.update();
        f.draw();
    });
    requestAnimationFrame(animateSnow);
}

window.addEventListener('resize', resize);
initSnow();


/* App Logic */
let names = []; // Array of strings
let nameEmojis = {}; // Map name -> emoji
let matches = {}; // sender -> receiver
let revealOrder = [];
let currentRevealIndex = 0;

const girlEmojis = ['👩', '👱‍♀️', '👩‍🦰', '👩‍🦱', '👧', '👩‍🦳', '🤶', '🧚‍♀️'];

const nameInput = document.getElementById('nameInput');
const namesList = document.getElementById('namesList');
const drawBtn = document.getElementById('drawBtn');
const setupView = document.getElementById('setup-view');
const revealView = document.getElementById('reveal-view');
const cardContainer = document.getElementById('cardContainer');
const resultsArea = document.getElementById('results-area');
const resultsList = document.getElementById('resultsList');
const restartBtn = document.getElementById('restartBtn');

function handleEnter(e) {
    if (e.key === 'Enter') addName();
}

function getRandomEmoji() {
    return girlEmojis[Math.floor(Math.random() * girlEmojis.length)];
}

function addName() {
    const name = nameInput.value.trim();
    if (name && !names.includes(name)) {
        names.push(name);
        nameEmojis[name] = getRandomEmoji();
        renderNames();
        nameInput.value = '';
        nameInput.focus();
    } else if (names.includes(name)) {
        alert('Bu isim zaten listede var!');
    }
    updateButtons();
}

function removeName(name) {
    names = names.filter(n => n !== name);
    delete nameEmojis[name];
    renderNames();
    updateButtons();
}

function renderNames() {
    namesList.innerHTML = names.map(name => `
        <div class="name-tag">
            <span style="font-size:1.2em">${nameEmojis[name] || '👩'}</span>
            <span>${name}</span>
            <span class="delete-tag" onclick="removeName('${name}')">×</span>
        </div>
    `).join('');
}

function updateButtons() {
    drawBtn.disabled = names.length < 2;
}

function startDraw() {
    if (names.length < 2) return;

    // Secret Santa Logic: Derangement (no one picks themselves)
    let receivers = [...names];
    let isValid = false;

    // Simple shuffle and check approach (efficient enough for small groups)
    while (!isValid) {
        // Shuffle receivers
        for (let i = receivers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
        }

        // Check for self-matches
        isValid = true;
        for (let i = 0; i < names.length; i++) {
            if (names[i] === receivers[i]) {
                isValid = false;
                break;
            }
        }
    }

    // Map matches
    matches = {};
    names.forEach((name, i) => {
        matches[name] = receivers[i];
    });

    // Prepare reveal order
    revealOrder = [...names];
    currentRevealIndex = 0;

    // Clear previous results
    resultsList.innerHTML = '';
    resultsArea.classList.remove('hidden');
    restartBtn.classList.add('hidden');

    // Switch View
    setupView.classList.remove('active');
    setTimeout(() => {
        setupView.style.display = 'none';
        revealView.style.display = 'block';
        setTimeout(() => revealView.classList.add('active'), 50);
        showNextReveal();
    }, 500);
}

function showNextReveal() {
    cardContainer.innerHTML = ''; // Clear container

    if (currentRevealIndex >= revealOrder.length) {
        cardContainer.innerHTML = `
            <div class="reveal-card">
                <h3>🎉 Çekiliş Tamamlandı! 🎉</h3>
                <p>Herkese Mutlu Yıllar!</p>
            </div>
        `;
        restartBtn.classList.remove('hidden');
        return;
    }

    const currentName = revealOrder[currentRevealIndex];
    const emoji = nameEmojis[currentName] || '👩';

    const card = document.createElement('div');
    card.className = 'reveal-card';
    card.innerHTML = `
        <h3>Sıra: <strong>${emoji} ${currentName}</strong></h3>
        <p class="instruction">Sonucu görmek için karta tıkla ✨</p>
        <div class="result" id="resultText">???</div>
    `;

    // Use addEventListener to avoid string escaping issues with names
    card.onclick = () => revealResult(card, currentName);

    cardContainer.appendChild(card);
}

function revealResult(cardElement, currentName) {
    // Prevent double clicking or interrupting animation
    if (cardElement.classList.contains('revealing') || cardElement.classList.contains('revealed')) return;

    cardElement.classList.add('revealing');
    const resultElement = cardElement.querySelector('.result');
    const instruction = cardElement.querySelector('.instruction');
    const matchName = matches[currentName];

    // Hide instruction
    instruction.style.display = 'none';
    resultElement.style.display = 'block';

    // Suspense Animation
    let iterations = 0;
    const maxIterations = 20; // 2 seconds
    const interval = setInterval(() => {
        // Show random names during suspense
        const randomName = names[Math.floor(Math.random() * names.length)];
        resultElement.innerText = `🎲 ${randomName}`; // Add dice or something for effect
        iterations++;

        if (iterations >= maxIterations) {
            clearInterval(interval);
            // Final Reveal
            const matchEmoji = nameEmojis[matchName] || '🎁';
            resultElement.innerText = `${matchEmoji} ${matchName}`;
            cardElement.classList.add('revealed');
            cardElement.classList.remove('revealing');

            // Add to results list
            addToResults(currentName, matchName);

            // Show Next Button
            const nextBtn = document.createElement('button');
            nextBtn.innerText = 'Sıradaki Kişi 👉';
            nextBtn.className = 'primary-btn';
            nextBtn.style.marginTop = '1rem';

            // Prevent bubbling if user clicks button (event though card click is handled)
            nextBtn.onclick = (e) => {
                e.stopPropagation();
                currentRevealIndex++;
                showNextReveal();
            };

            // Animation for button appearance
            nextBtn.style.animation = 'fadeIn 0.5s ease';
            cardElement.appendChild(nextBtn);
        }
    }, 100);
}

function addToResults(sender, receiver) {
    const li = document.createElement('li');
    li.style.animation = 'fadeIn 0.5s ease';
    li.innerHTML = `
        <span>${nameEmojis[sender]} ${sender}</span>
        <span style="color:var(--primary-gold)">➜</span>
        <span>${nameEmojis[receiver]} ${receiver}</span>
    `;
    resultsList.appendChild(li);
    // Scroll to bottom
    resultsList.scrollTop = resultsList.scrollHeight;
}

function resetApp() {
    revealView.classList.remove('active');
    setTimeout(() => {
        revealView.style.display = 'none';
        setupView.style.display = 'block';
        setTimeout(() => setupView.classList.add('active'), 50);

        // Clear state
        names = [];
        nameEmojis = {}; // Reset emojis
        matches = {};
        renderNames();
        updateButtons();

        // Hide results area
        resultsArea.classList.add('hidden');
        resultsList.innerHTML = '';
        restartBtn.classList.add('hidden');
    }, 500);
}
