// Bancamiga EventSnap - Application Logic
// Optimized for local file (file://), GitHub Pages, and mobile devices

const video = document.getElementById('preview');
const canvas = document.getElementById('overlay-canvas');
const ctx = canvas.getContext('2d');
const captureBtn = document.getElementById('capture-btn');
const galleryPreview = document.getElementById('gallery-preview');
const capturedImg = document.getElementById('captured-image');
const retakeBtn = document.getElementById('retake-btn');
const uploadBtn = document.getElementById('upload-btn');
const flash = document.getElementById('capture-flash');
const uploadOverlay = document.querySelector('.upload-overlay');
const welcomeOverlay = document.getElementById('welcome-overlay');
const startBtn = document.getElementById('start-btn');
const switchCameraBtn = document.getElementById('switch-camera-btn');
const modeBtns = document.querySelectorAll('.mode-btn');
const boomerangProgress = document.getElementById('boomerang-progress');
const progressBar = boomerangProgress.querySelector('.progress-bar');

let currentStream = null;
let currentFilter = 'none';
let currentFacingMode = 'user'; // 'user' o 'environment'
let currentMode = 'photo'; // 'photo' o 'boomerang'
let isCapturing = false;

// CONFIGURACIÓN: Pega aquí la URL de tu Google Apps Script
const GOOGLE_SCRIPT_URL = 'ESCRIBE_AQUI_TU_URL_DE_SCRIPT';

const FILTERS = {
    none: '',
    sepia: 'sepia(0.8)',
    grayscale: 'grayscale(1)',
    bancamiga: 'contrast(1.1) saturate(1.3) brightness(1.05) hue-rotate(-10deg)'
};

// --- CAMERA LOGIC ---

async function initCamera() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
    }

    const constraints = {
        video: {
            facingMode: currentFacingMode,
            width: { ideal: 1920 }, // Alta definición
            height: { ideal: 1080 }
        },
        audio: false
    };

    try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            currentStream = await navigator.mediaDevices.getUserMedia(constraints);
            video.srcObject = currentStream;
            video.style.display = 'block';

            video.onloadedmetadata = () => {
                adjustCanvas();
            };
        } else {
            throw new Error("No mediaDevices");
        }
    } catch (err) {
        console.error("Camera error:", err);
        video.style.display = 'none';
        showStatusMessage("⚠️ Cámara no disponible. Usando modo simulación.");
    }
}

function adjustCanvas() {
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1920;
}

switchCameraBtn.addEventListener('click', () => {
    currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
    initCamera();
});

// --- CAPTURE LOGIC ---

captureBtn.addEventListener('click', () => {
    if (isCapturing) return;

    if (currentMode === 'photo') {
        capturePhoto();
    } else {
        captureBoomerang();
    }
});

function capturePhoto() {
    triggerFlash();

    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = canvas.width;
    finalCanvas.height = canvas.height;
    const fCtx = finalCanvas.getContext('2d');

    // Draw base (video or gradient)
    if (video.srcObject) {
        fCtx.filter = FILTERS[currentFilter];
        fCtx.drawImage(video, 0, 0, finalCanvas.width, finalCanvas.height);
    } else {
        drawGradient(fCtx);
    }

    // Add Branding & show preview
    addBrandingAndPreview(finalCanvas);
}

async function captureBoomerang() {
    isCapturing = true;
    boomerangProgress.classList.remove('hidden');
    progressBar.style.width = '0%';

    const frames = [];
    const frameCount = 20; // ~2 seconds @ 10fps
    const interval = 100;

    for (let i = 0; i < frameCount; i++) {
        const frameCanvas = document.createElement('canvas');
        frameCanvas.width = canvas.width / 2; // Low res for processing
        frameCanvas.height = canvas.height / 2;
        const fCtx = frameCanvas.getContext('2d');

        fCtx.filter = FILTERS[currentFilter];
        fCtx.drawImage(video, 0, 0, frameCanvas.width, frameCanvas.height);
        frames.push(frameCanvas);

        progressBar.style.width = `${((i + 1) / frameCount) * 100}%`;
        await new Promise(r => setTimeout(r, interval));
    }

    boomerangProgress.classList.add('hidden');
    isCapturing = false;

    // Create animated sequence
    // Note: Creating a real GIF/Video in browser is heavy. 
    // We'll use a sequence replay in the preview.
    playBoomerangSequence(frames);
}

function playBoomerangSequence(frames) {
    let i = 0;
    let direction = 1;

    // Stitch the first frame for the final export preview
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = canvas.width;
    finalCanvas.height = canvas.height;
    const fCtx = finalCanvas.getContext('2d');
    fCtx.drawImage(frames[0], 0, 0, finalCanvas.width, finalCanvas.height);
    addBrandingAndPreview(finalCanvas);

    // Dynamic animation on the preview image (conceptual)
    const originalSrc = capturedImg.src;
    const interval = setInterval(() => {
        if (galleryPreview.classList.contains('hidden')) {
            clearInterval(interval);
            return;
        }

        const c = document.createElement('canvas');
        c.width = canvas.width;
        c.height = canvas.height;
        const ct = c.getContext('2d');
        ct.drawImage(frames[i], 0, 0, c.width, c.height);

        // Add branding on each frame of the preview
        const logo = new Image();
        logo.src = 'https://www.bancamiga.com/wp-content/uploads/2022/01/logo-bancamiga.png';
        logo.onload = () => {
            const padding = 20;
            const logoWidth = c.width * 0.25;
            const logoHeight = logoWidth * (logo.height / logo.width);
            ct.drawImage(logo, c.width - logoWidth - padding, c.height - logoHeight - padding, logoWidth, logoHeight);
            capturedImg.src = c.toDataURL('image/jpeg', 0.7);
        };

        i += direction;
        if (i >= frames.length - 1 || i <= 0) direction *= -1;
    }, 100);
}

function addBrandingAndPreview(tempCanvas) {
    const tCtx = tempCanvas.getContext('2d');
    const logo = new Image();
    logo.crossOrigin = "anonymous";
    logo.src = 'https://www.bancamiga.com/wp-content/uploads/2022/01/logo-bancamiga.png';

    logo.onload = () => {
        const padding = canvas.width * 0.05;
        const logoWidth = canvas.width * 0.25;
        const logoHeight = logoWidth * (logo.height / logo.width);

        tCtx.filter = 'none';
        tCtx.shadowColor = 'rgba(0,0,0,0.5)';
        tCtx.shadowBlur = 10;
        tCtx.drawImage(logo, tempCanvas.width - logoWidth - padding, tempCanvas.height - logoHeight - padding, logoWidth, logoHeight);

        capturedImg.src = tempCanvas.toDataURL('image/jpeg', 0.9);
        galleryPreview.classList.remove('hidden');
    };
}

// --- UTILS ---

function triggerFlash() {
    flash.classList.add('flash-anim');
    setTimeout(() => flash.classList.remove('flash-anim'), 400);
}

function drawGradient(tCtx) {
    const grad = tCtx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#00A3E0');
    grad.addColorStop(1, '#005696');
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, canvas.width, canvas.height);
}

function showStatusMessage(text) {
    const msg = document.createElement('div');
    msg.className = 'status-toast';
    msg.innerText = text;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 4000);
}

// --- UI EVENTS ---

startBtn.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    initCamera();
});

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelector('.mode-btn.active').classList.remove('active');
        btn.classList.add('active');
        currentMode = btn.dataset.mode;
    });
});

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelector('.filter-btn.active').classList.remove('active');
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        video.style.filter = FILTERS[currentFilter];
    });
});

retakeBtn.addEventListener('click', () => galleryPreview.classList.add('hidden'));

uploadBtn.addEventListener('click', async () => {
    if (GOOGLE_SCRIPT_URL.includes('ESCRIBE')) {
        alert("⚠️ Por favor configura tu Google Script URL en app.js");
        return;
    }
    uploadOverlay.classList.remove('hidden');
    try {
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify({ image: capturedImg.src })
        });
        setTimeout(() => {
            uploadOverlay.classList.add('hidden');
            galleryPreview.classList.add('hidden');
            alert("¡Subido con éxito a Google Drive! ✨");
        }, 1500);
    } catch (e) {
        uploadOverlay.classList.add('hidden');
        alert("Error al subir. Revisa tu conexión.");
    }
});
