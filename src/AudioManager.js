import * as THREE from 'three';

let listener; //virtual ears attached to the camera
let engineSound; //holds the engine audio object
let oceanSound; //holds the ocean audio object
let audioUnlocked = false; //tracks if the user interacted with the page yet (browsers block autoplay)
let isMuted = false; //tracks mute state for the M toggle

export function InitAudio(
    camera,
    plane = true, //kept optional so existing InitAudio(camera, plane) calls don't break
    enginePath = 'models/audio/plane.mp3',
    oceanPath = 'models/audio/ocean.mp3'
) {
    listener = new THREE.AudioListener(); //create the ears
    camera.add(listener); //stick the ears onto the camera

    const audioLoader = new THREE.AudioLoader(); //downloads and decodes audio files

    // 1. non-positional engine sound
    if (plane)
    {
        engineSound = new THREE.Audio(listener); //regular audio, plays at the same volume everywhere
        audioLoader.load(
            enginePath,
            (buffer) => { //runs once the mp3 finishes loading
                engineSound.setBuffer(buffer); //attach the decoded audio data
                engineSound.setLoop(true); //repeat forever
                engineSound.setVolume(1.0); //full blast

                if (audioUnlocked && !engineSound.isPlaying) engineSound.play(); //start right away if user already clicked/pressed a key
            },
            undefined, //skip progress callback
            (err) => console.error('Engine load error:', err) //log if file path is wrong or fails to load
        );
    }

    // 2. ocean loop (volume scales with camera altitude in UpdateAudio)
    oceanSound = new THREE.Audio(listener);
    audioLoader.load(
        oceanPath,
        (buffer) => {
            oceanSound.setBuffer(buffer);
            oceanSound.setLoop(true);
            oceanSound.setVolume(0.25); //quieter so it doesn't drown out the engine

            if (audioUnlocked && !oceanSound.isPlaying) oceanSound.play();
        },
        undefined,
        (err) => console.error('Ocean load error:', err)
    );

    const unlock = () => { //browsers won't play audio until a real user gesture happens
        if (audioUnlocked) return; //only needs to run once
        audioUnlocked = true;

        if (listener.context.state === 'suspended') { //wake up Web Audio if the browser paused it
            listener.context.resume();
        }
        if (engineSound?.buffer && !engineSound.isPlaying) engineSound.play(); //start engine if loaded
        if (oceanSound?.buffer && !oceanSound.isPlaying) oceanSound.play(); //start ocean if loaded

        window.removeEventListener('pointerdown', unlock); //clean up listeners after unlocking
        window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock); //unlock on first click/tap
    window.addEventListener('keydown', unlock); //or on first key press

    // Press M to mute/unmute
    window.addEventListener('keydown', (e) => {
        if (e.key.toLowerCase() === 'm') {
            ToggleAudio();
        }
    });
}

export function UpdateAudio(cameraPos) {
    if (!oceanSound || !oceanSound.isPlaying) return; //nothing to update if ocean isn't playing

    // Loud near water (y <= 10), fades smoothly to silent at y >= 180
    const altitude = Math.max(0, cameraPos.y); //don't let negative y mess up the math
    const t = THREE.MathUtils.clamp(1 - altitude / 600, 0, 1); //maps height 0..180 to 1..0
    oceanSound.setVolume(t * 0.25); //scale ocean volume by that factor
}

export function ToggleAudio() {
    if (!listener) return false; //safety check if called before InitAudio

    isMuted = !isMuted; //flip mute flag
    listener.setMasterVolume(isMuted ? 0 : 1); //mute/unmute everything at once without messing up UpdateAudio
    return isMuted;
}

export function IsAudioMuted() {
    return isMuted; //getter in case anything else needs to check mute state
}