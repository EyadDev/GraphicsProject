const overlay = document.getElementById('setup-overlay');
const checkbox = document.getElementById('planeCameraToggle');
const startBtn = document.getElementById('startBtn');

export function setupStartUI(onStart) {
    startBtn.addEventListener('click', () => {
        const usePlaneCamera = checkbox.checked;
        overlay.remove();
        onStart(usePlaneCamera);
    });
}