import * as THREE from 'three';

let listener;
let engineSound;
let oceanSound;
let audioUnlocked = false;

export function InitAudio(camera, enginePath = 'models/audio/plane.mp3', oceanPath = 'models/audio/ocean.mp3') {
    listener = new THREE.AudioListener();
    camera.add(listener);

    const audioLoader = new THREE.AudioLoader();

    //engine loop
    engineSound = new THREE.Audio(listener);
    audioLoader.load(enginePath, (buffer) => {
        engineSound.setBuffer(buffer);
        engineSound.setLoop(true);
        engineSound.setVolume(0.5);
        if (audioUnlocked && !engineSound.isPlaying) engineSound.play();
    });

    //ocean loop
    oceanSound = new THREE.Audio(listener);
    audioLoader.load(oceanPath, (buffer) => {
        oceanSound.setBuffer(buffer);
        oceanSound.setLoop(true);
        oceanSound.setVolume(0.4);
        if (audioUnlocked && !oceanSound.isPlaying) oceanSound.play();
    });

    // Browsers block autoplay until a user gesture
    const unlock = () => {
        if (audioUnlocked) return;
        audioUnlocked = true;

        if (listener.context.state === 'suspended') {
            listener.context.resume();
        }
        if (engineSound?.buffer && !engineSound.isPlaying) engineSound.play();
        if (oceanSound?.buffer && !oceanSound.isPlaying) oceanSound.play();

        window.removeEventListener('click', unlock);
        window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
}