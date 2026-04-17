let scene, camera, renderer, particleSystem;
let particlesCount = 10000;
let targetPositions = new Float32Array(particlesCount * 3);

function init() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount * 3; i++) {
        pos[i] = (Math.random() - 0.5) * 10;
        targetPositions[i] = pos[i];
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
        size: 0.03,
        color: 0x00ffcc,
        transparent: true,
        blending: THREE.AdditiveBlending
    });

    particleSystem = new THREE.Points(geo, mat);
    scene.add(particleSystem);
}

const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

hands.onResults((results) => {
    const posAttr = particleSystem.geometry.attributes.position;
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const hand = results.multiHandLandmarks[0];
        
        // Deteksi Gestur Buka/Tutup (Jarak Jempol ke Kelingking)
        const dist = Math.sqrt(Math.pow(hand[4].x - hand[20].x, 2) + Math.pow(hand[4].y - hand[20].y, 2));
        
        // Deteksi Jari Terangkat
        const isIndexUp = hand[8].y < hand[6].y;
        const isMiddleUp = hand[12].y < hand[10].y;
        const isRingUp = hand[16].y < hand[14].y;

        const hX = (hand[9].x - 0.5) * -10;
        const hY = (hand[9].y - 0.5) * -10;

        for (let i = 0; i < particlesCount; i++) {
            let ix = i * 3;
            let factor = 1.0;

            if (dist > 0.4) factor = 1.6; // Terbuka -> Menjauh
            if (dist < 0.15) factor = 0.1; // Mengepal -> Mendekat

            // Jika jari tertentu berdiri, ubah pola sedikit (offset posisi)
            let tx = targetPositions[ix];
            let ty = targetPositions[ix+1];

            if (isIndexUp && !isMiddleUp) { // Contoh: Mode Saturnus (Melingkar)
                const angle = (i / particlesCount) * Math.PI * 2;
                tx = Math.cos(angle) * 2;
                ty = Math.sin(angle) * 0.5;
            }

            posAttr.array[ix] += ((tx * factor + hX) - posAttr.array[ix]) * 0.1;
            posAttr.array[ix+1] += ((ty * factor + hY) - posAttr.array[ix+1]) * 0.1;
        }
    }
    posAttr.needsUpdate = true;
});

const videoElement = document.getElementById('video-preview');
const cameraInput = new Camera(videoElement, {
    onFrame: async () => { await hands.send({ image: videoElement }); },
    width: 640, height: 480
});

init();
cameraInput.start();
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();
