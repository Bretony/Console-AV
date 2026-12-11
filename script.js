// Limite "SEO ochiometric" pentru performanță optimă
const MAX_ITEMS = 15;
const MAX_VIDEOS = 3;

// Stare aplicație
let mediaList = [];
let audioDuration = 0;
let currentIndex = -1;
let isVideoAudioOn = false;
let cursorTimer = null;

// Elemente DOM
const audioInput = document.getElementById('audioInput');
const selectedTrackName = document.getElementById('selectedTrackName');
const blankButtons = document.querySelectorAll('.btn-blank');
const mediaInput = document.getElementById('mediaInput');
const audioPlayer = document.getElementById('audioPlayer');
const btnPlay = document.getElementById('btnPlay');
const btnStop = document.getElementById('btnStop');
const btnReset = document.getElementById('btnReset');
const btnVideoAudio = document.getElementById('btnVideoAudio');
const playlistContainer = document.getElementById('playlistContainer');

const monitor = document.getElementById('monitor');
const screenImg = document.getElementById('screenImg');
const screenVideo = document.getElementById('screenVideo');
const placeholder = document.getElementById('placeholder');
const commentZone = document.getElementById('commentZone');
const commentBox = document.getElementById('commentBox');

const progressBar = document.getElementById('progressBar');
const currentTimeEl = document.getElementById('currentTime');
const totalTimeEl = document.getElementById('totalTime');
const itemCountEl = document.getElementById('itemCount');
const autoPhotoTimeEl = document.getElementById('autoPhotoTime');
const statsBar = document.querySelector('.stats-bar');

// Inserăm cele 3 puncte oarbe în bara de status
const blindDots = document.createElement('div');
blindDots.className = 'blind-dots';
blindDots.innerHTML = '<span></span><span></span><span></span>';
statsBar.appendChild(blindDots);

// Ascundere cursor după 2 secunde pe ecran
monitor.addEventListener('mousemove', () => {
    monitor.classList.remove('hide-cursor');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(() => {
        monitor.classList.add('hide-cursor');
    }, 2000);
});

monitor.addEventListener('mouseleave', () => {
    clearTimeout(cursorTimer);
    monitor.classList.remove('hide-cursor');
});

// Formatare timp MM:SS
function formatTime(sec) {
    if (!sec || isNaN(sec)) return "00:00";
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// Verifică sigur dacă un fișier este video sau poză
function detectMediaType(file) {
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('image/')) return 'image';
    const ext = file.name.split('.').pop().toLowerCase();
    if (['mp4', 'mov', 'webm', 'avi', 'mkv'].includes(ext)) return 'video';
    return 'image';
}

// 1A. Încărcare Melodie din dispozitivul utilizatorului
audioInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    stopPlayback();
    if (audioPlayer.src && audioPlayer.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioPlayer.src);
    }
    blankButtons.forEach(b => b.classList.remove('active-blank'));
    if (selectedTrackName) {
        selectedTrackName.classList.remove('visible');
        selectedTrackName.textContent = '';
    }

    const url = URL.createObjectURL(file);
    audioPlayer.src = url;
    audioPlayer.onloadedmetadata = () => {
        audioDuration = audioPlayer.duration;
        totalTimeEl.textContent = formatTime(audioDuration);
        recalculateDurations();
    };
});

// 1B. Selectare Melodie din folderul melodii/
blankButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        stopPlayback();
        if (audioPlayer.src && audioPlayer.src.startsWith('blob:')) {
            URL.revokeObjectURL(audioPlayer.src);
        }
        audioInput.value = '';

        blankButtons.forEach(b => b.classList.remove('active-blank'));
        btn.classList.add('active-blank');

        if (selectedTrackName) {
            selectedTrackName.textContent = btn.dataset.title || btn.textContent;
            selectedTrackName.classList.add('visible');
        }

        audioPlayer.src = btn.dataset.file;
        audioPlayer.load();
        audioPlayer.onloadedmetadata = () => {
            audioDuration = audioPlayer.duration;
            totalTimeEl.textContent = formatTime(audioDuration);
            recalculateDurations();
        };
    });
});

// 2. Încărcare Poze și Clipuri
mediaInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files);
    
    for (const file of files) {
        if (mediaList.length >= MAX_ITEMS) break;

        const type = detectMediaType(file);
        const currentVideos = mediaList.filter(i => i.type === 'video');

        if (type === 'video') {
            if (audioDuration === 0 || currentVideos.length >= MAX_VIDEOS) {
                blindDots.classList.add('video-locked');
                continue;
            }

            const url = URL.createObjectURL(file);
            const duration = await getVideoDuration(url);
            const usedVideoTime = currentVideos.reduce((sum, v) => sum + v.duration, 0);

            if (usedVideoTime + duration >= audioDuration) {
                URL.revokeObjectURL(url);
                blindDots.classList.add('video-locked');
                continue;
            }

            mediaList.push({
                id: Date.now() + Math.random(),
                type: 'video',
                name: file.name,
                url: url,
                duration: duration,
                comment: ''
            });
        } else {
            const url = URL.createObjectURL(file);
            mediaList.push({
                id: Date.now() + Math.random(),
                type: 'image',
                name: file.name,
                url: url,
                duration: 0,
                comment: ''
            });
        }
    }

    mediaInput.value = '';
    recalculateDurations();
});

function getVideoDuration(url) {
    return new Promise((resolve) => {
        const tempVideo = document.createElement('video');
        tempVideo.src = url;
        tempVideo.onloadedmetadata = () => resolve(tempVideo.duration);
        tempVideo.onerror = () => resolve(5);
    });
}

function recalculateDurations() {
    const videos = mediaList.filter(i => i.type === 'video');
    const images = mediaList.filter(i => i.type === 'image');

    const totalVideoTime = videos.reduce((sum, v) => sum + v.duration, 0);
    const remainingTime = Math.max(0, audioDuration - totalVideoTime);
    
    const isVideoSpaceClosed = videos.length >= MAX_VIDEOS || (audioDuration > 0 && remainingTime < 1);
    
    if (isVideoSpaceClosed) {
        blindDots.classList.add('video-locked');
        mediaInput.setAttribute('accept', 'image/*');
    } else {
        blindDots.classList.remove('video-locked');
        mediaInput.setAttribute('accept', 'image/*,video/*');
    }

    mediaInput.disabled = mediaList.length >= MAX_ITEMS;

    const perImageTime = images.length > 0 ? (remainingTime / images.length) : 0;

    mediaList.forEach(item => {
        if (item.type === 'image') {
            item.duration = perImageTime;
        }
    });

    itemCountEl.textContent = `Elemente: ${mediaList.length}/${MAX_ITEMS}`;
    autoPhotoTimeEl.textContent = `Timp/Poză: ${perImageTime.toFixed(1)}s`;
    renderPlaylist();
}

function renderPlaylist() {
    playlistContainer.innerHTML = '';
    mediaList.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = `playlist-item ${index === currentIndex ? 'active-item' : ''}`;

        const topRow = document.createElement('div');
        topRow.className = 'item-top';
        topRow.innerHTML = `
            <span class="item-name" title="${item.name}">${item.type === 'video' ? '🎬' : '🖼️'} ${item.name}</span>
            <span class="item-duration">${item.duration.toFixed(1)}s</span>
            <div class="item-actions">
                <button onclick="moveItem(${index}, -1)">▲</button>
                <button onclick="moveItem(${index}, 1)">▼</button>
                <button onclick="removeItem(${index})" style="color:#ff4757">✕</button>
            </div>
        `;
        div.appendChild(topRow);

        if (item.type === 'image') {
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'comment-input';
            input.placeholder = '💬 ...';
            input.value = item.comment;
            input.addEventListener('input', (e) => {
                item.comment = e.target.value;
                if (index === currentIndex) updateCommentDisplay(item);
            });
            div.appendChild(input);
        }

        playlistContainer.appendChild(div);
    });
}

window.moveItem = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= mediaList.length) return;
    const temp = mediaList[index];
    mediaList[index] = mediaList[newIndex];
    mediaList[newIndex] = temp;
    renderPlaylist();
};

window.removeItem = (index) => {
    URL.revokeObjectURL(mediaList[index].url);
    mediaList.splice(index, 1);
    recalculateDurations();
};

commentZone.addEventListener('click', () => {
    commentZone.classList.toggle('tapped');
});

function updateCommentDisplay(item) {
    commentZone.classList.remove('tapped');
    if (item && item.type === 'image' && item.comment.trim() !== '') {
        commentBox.textContent = item.comment;
        commentZone.classList.add('has-comment');
    } else {
        commentZone.classList.remove('has-comment');
        commentBox.textContent = '';
    }
}

// Progress Bar interactiv (Seek la click)
progressBar.addEventListener('click', (e) => {
    if (!audioPlayer.src || audioDuration <= 0) return;
    const rect = progressBar.getBoundingClientRect();
const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
const newTime = clickRatio * audioDuration;
audioPlayer.currentTime = newTime;
syncMediaToTime(newTime, true);
});
function syncMediaToTime(cur, isSeek = false) {
currentTimeEl.textContent = formatTime(cur);
if (audioDuration > 0) {
progressBar.value = (cur / audioDuration) * 100;
}
if (mediaList.length === 0) return;
let accumulated = 0;
let targetIndex = -1;
let itemStartTime = 0;
for (let i = 0; i < mediaList.length; i++) {
if (cur <= accumulated + mediaList[i].duration) {
targetIndex = i;
itemStartTime = accumulated;
break;
}
accumulated += mediaList[i].duration;
}
if (targetIndex === -1 && mediaList.length > 0) {
targetIndex = mediaList.length - 1;
itemStartTime = accumulated - mediaList[targetIndex].duration;
}
if (targetIndex !== currentIndex) {
currentIndex = targetIndex;
showMedia(mediaList[currentIndex], cur - itemStartTime);
renderPlaylist();
} else if (isSeek && mediaList[currentIndex]?.type === 'video') {
screenVideo.currentTime = Math.max(0, cur - itemStartTime);
}
}
audioPlayer.addEventListener('timeupdate', () => {
syncMediaToTime(audioPlayer.currentTime, false);
});
if (btnVideoAudio) {
btnVideoAudio.addEventListener('click', () => {
isVideoAudioOn = !isVideoAudioOn;
if (isVideoAudioOn) {
btnVideoAudio.textContent = "🔊 Sunet Clipuri: ON";
btnVideoAudio.classList.add('active');
screenVideo.muted = false;
if (currentIndex !== -1 && mediaList[currentIndex]?.type === 'video') {
audioPlayer.volume = 0.25;
}
} else {
btnVideoAudio.textContent = "🔇 Sunet Clipuri: OFF";
btnVideoAudio.classList.remove('active');
screenVideo.muted = true;
audioPlayer.volume = 1.0;
}
});
}
function showMedia(item, offsetSec = 0) {
placeholder.style.display = 'none';
if (!item) return;
if (item.type === 'image') {
screenVideo.pause();
screenVideo.classList.remove('active');
screenImg.src = item.url;
screenImg.classList.add('active');
updateCommentDisplay(item);
audioPlayer.volume = 1.0;
} else {
screenImg.classList.remove('active');
updateCommentDisplay(null);
screenVideo.src = item.url;
screenVideo.muted = !isVideoAudioOn;
screenVideo.currentTime = Math.max(0, offsetSec);
screenVideo.classList.add('active');
if (!audioPlayer.paused) {
screenVideo.play().catch(() => {});
}
audioPlayer.volume = isVideoAudioOn ? 0.25 : 1.0;
}
}
btnPlay.addEventListener('click', () => {
if (!audioPlayer.src) return;
if (audioPlayer.paused) {
audioPlayer.muted = false;
audioPlayer.volume = 1.0;
audioPlayer.play();
if (currentIndex !== -1 && mediaList[currentIndex]?.type === 'video') {
screenVideo.play();
}
btnPlay.textContent = "❚❚ PAUSE";
} else {
audioPlayer.pause();
screenVideo.pause();
btnPlay.textContent = "▶ PLAY";
}
});
function stopPlayback() {
audioPlayer.pause();
audioPlayer.currentTime = 0;
audioPlayer.volume = 1.0;
screenVideo.pause();
screenVideo.currentTime = 0;
currentIndex = -1;
btnPlay.textContent = "▶ PLAY";
screenImg.classList.remove('active');
screenVideo.classList.remove('active');
updateCommentDisplay(null);
placeholder.style.display = 'block';
currentTimeEl.textContent = "00:00";
progressBar.value = 0;
renderPlaylist();
}
btnStop.addEventListener('click', stopPlayback);
btnReset.addEventListener('click', () => {
stopPlayback();
mediaList.forEach(item => URL.revokeObjectURL(item.url));
if (audioPlayer.src && audioPlayer.src.startsWith('blob:')) {
URL.revokeObjectURL(audioPlayer.src);
}
mediaList = [];
audioPlayer.removeAttribute('src');
audioDuration = 0;
audioInput.value = '';
mediaInput.value = '';
mediaInput.disabled = false;
mediaInput.setAttribute('accept', 'image/,video/');
blindDots.classList.remove('video-locked');
blankButtons.forEach(b => b.classList.remove('active-blank'));
if (selectedTrackName) {
selectedTrackName.classList.remove('visible');
selectedTrackName.textContent = '';
}
isVideoAudioOn = false;
screenVideo.muted = true;
if (btnVideoAudio) {
btnVideoAudio.textContent = "🔇 Sunet Clipuri: OFF";
btnVideoAudio.classList.remove('active');
}
totalTimeEl.textContent = "00:00";
recalculateDurations();
});

// --- MOD FULLSCREEN PE MONITOR ---
const btnFullscreen = document.getElementById('btnFullscreen');

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        monitor.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
}

if (btnFullscreen) {
    btnFullscreen.addEventListener('click', toggleFullscreen);
}
monitor.addEventListener('dblclick', toggleFullscreen);
