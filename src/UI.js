const overlay = document.getElementById('setup-overlay');
const checkbox1 = document.getElementById('planeCameraToggle');
const startBtn = document.getElementById('startBtn');
const checkbox2 = document.getElementById('realisticControlsToggle');

export function setupStartUI(onStart) {
    startBtn.addEventListener('click', () => {
        const usePlaneCamera = checkbox1.checked;
        const useRealisticControls = checkbox2.checked;
        overlay.remove();
        onStart(usePlaneCamera, useRealisticControls);
    });
}