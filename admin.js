/* Canvas & Snow Logic (Shared) */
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

/* Admin Logic */
const DB_KEY = 'santaDB';
const girlEmojis = ['👩', '👱‍♀️', '👩‍🦰', '👩‍🦱', '👧', '👩‍🦳', '🤶', '🧚‍♀️'];

// Elements
const nameInput = document.getElementById('nameInput');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const userTableBody = document.getElementById('userTableBody');
const statusBadge = document.getElementById('statusBadge');
const drawBtn = document.getElementById('drawBtn');

// Initial Load
let currentData = { users: [], matches: {}, isDrawn: false };

loadDB();

async function loadDB() {
    try {
        const response = await fetch('data.json?t=' + new Date().getTime()); // Prevent caching
        if (response.ok) {
            currentData = await response.json();
        } else {
            console.warn('data.json bulunamadı veya okunamadı, varsayılan veri kullanılıyor.');
        }
    } catch (e) {
        console.error('Veri yüklenirken hata:', e);
    }
    updateUI(currentData);
}

// In-memory update only
function saveDB(data) {
    currentData = data;
    updateUI(data);
    // Note: We don't save to file here. User must click "Download".
}

function downloadData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "data.json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function getDB() {
    return JSON.parse(JSON.stringify(currentData)); // Return copy
}

function updateUI(data) {
    // Render Table
    userTableBody.innerHTML = data.users.map((u, i) => `
        <tr>
            <td>${u.emoji} ${u.name}</td>
            <td>${u.username}</td>
            <td>${u.password}</td>
            <td><button onclick="deleteUser(${i})" style="padding:5px 10px; background:#e74c3c; color:white;">Sil</button></td>
        </tr>
    `).join('');

    // Status
    if (data.isDrawn) {
        statusBadge.innerText = 'Durum: ✅ Çekiliş Yapıldı';
        statusBadge.style.background = 'rgba(46, 204, 113, 0.2)';
        statusBadge.style.color = '#2ecc71';
        drawBtn.innerText = 'Çekilişi Yenile 🔄';
    } else {
        statusBadge.innerText = 'Durum: ⏳ Bekleniyor';
        statusBadge.style.background = 'rgba(255, 255, 255, 0.1)';
        statusBadge.style.color = '#fff';
        drawBtn.innerText = '🎲 Çekilişi Başlat';
    }
}

function getRandomEmoji() {
    return girlEmojis[Math.floor(Math.random() * girlEmojis.length)];
}

function addUser() {
    const name = nameInput.value.trim();
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (!name || !username || !password) {
        alert('Lütfen tüm alanları doldurun!');
        return;
    }

    const db = getDB();
    // Check duplicates
    if (db.users.find(u => u.username === username)) {
        alert('Bu kullanıcı adı zaten alınmış!');
        return;
    }

    db.users.push({
        name,
        username,
        password,
        emoji: getRandomEmoji()
    });

    // Invalidate draw if new user added
    db.isDrawn = false;
    db.matches = {};

    saveDB(db);

    // Clear inputs
    nameInput.value = '';
    usernameInput.value = '';
    passwordInput.value = '';
    nameInput.focus();
}

function deleteUser(index) {
    if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;
    const db = getDB();
    db.users.splice(index, 1);
    db.isDrawn = false;
    db.matches = {}; // Reset matches
    saveDB(db);
}

function runDraw() {
    const db = getDB();
    if (db.users.length < 2) {
        alert('Çekiliş için en az 2 kişi gerekli!');
        return;
    }

    if (db.isDrawn) {
        if (!confirm('Çekiliş zaten yapılmış. Yeniden yapmak mevcut eşleşmeleri bozar. Devam edilsin mi?')) return;
    }

    // Logic
    let names = db.users.map(u => u.name);
    let receivers = [...names];
    let isValid = false;

    // Derangement shuffle
    while (!isValid) {
        for (let i = receivers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
        }
        isValid = true;
        for (let i = 0; i < names.length; i++) {
            if (names[i] === receivers[i]) {
                isValid = false;
                break;
            }
        }
    }

    // Assign matches based on Username -> Match Name
    // We map username to the person they drew
    db.matches = {};
    db.users.forEach((u, i) => {
        db.matches[u.username] = receivers[i];
    });

    db.isDrawn = true;
    saveDB(db);
    alert('Çekiliş başarıyla yapıldı! Lütfen "💾 Verileri İndir" butonuna basarak data.json dosyasını indirin ve sunucuya yükleyin.');
}

function resetSystem() {
    if (confirm('TÜM VERİLER SİLİNECEK! Emin misiniz?')) {
        saveDB({ users: [], matches: {}, isDrawn: false });
    }
}
