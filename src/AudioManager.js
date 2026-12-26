import * as THREE from 'three';

let listener;
let engineSound;
let oceanSound;
let audioUnlocked = false;
let isMuted = false;

export function InitAudio(
    camera,
    plane = true,
    enginePath = 'models/audio/plane.mp3',
    oceanPath = 'models/audio/ocean.mp3'
) {
    listener = new THREE.AudioListener();
    camera.add(listener);

    const audioLoader = new THREE.AudioLoader();

    console.log(plane)

    // 1. Non-positional engine sound (constant full volume everywhere)
    if (plane) {
        engineSound = new THREE.Audio(listener);
        audioLoader.load(
            enginePath,
            (buffer) => {
                engineSound.setBuffer(buffer);
                engineSound.setLoop(true);
                engineSound.setVolume(1.0);

                if (audioUnlocked && !engineSound.isPlaying) engineSound.play();
            },
            undefined,
            (err) => console.error('Engine load error:', err)
        );
    }

    // 2. Ocean loop (volume scales with camera altitude in UpdateAudio)
    oceanSound = new THREE.Audio(listener);
    audioLoader.load(
        oceanPath,
        (buffer) => {
            oceanSound.setBuffer(buffer);
            oceanSound.setLoop(true);
            oceanSound.setVolume(0.25);

            if (audioUnlocked && !oceanSound.isPlaying) oceanSound.play();
        },
        undefined,
        (err) => console.error('Ocean load error:', err)
    );

    const unlock = () => {
        if (audioUnlocked) return;
        audioUnlocked = true;

        if (listener.context.state === 'suspended') {
            listener.context.resume();
        }
        if (engineSound?.buffer && !engineSound.isPlaying) engineSound.play();
        if (oceanSound?.buffer && !oceanSound.isPlaying) oceanSound.play();

        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    // Press M to mute/unmute
    window.addEventListener('keydown', (e) => {
        if (e.key.toLowerCase() === 'm') {
            ToggleAudio();
        }
    });
}

export function UpdateAudio(cameraPos) {
    if (!oceanSound || !oceanSound.isPlaying) return;

    // Loud near water (y <= 10), fades smoothly to silent at y >= 180
    const altitude = Math.max(0, cameraPos.y);
    const t = THREE.MathUtils.clamp(1 - altitude / 500, 0, 1);
    oceanSound.setVolume(t * 0.25);
}

export function ToggleAudio() {
    if (!listener) return false;

    isMuted = !isMuted;
    listener.setMasterVolume(isMuted ? 0 : 1);
    return isMuted;
}

export function IsAudioMuted() {
    return isMuted;
}