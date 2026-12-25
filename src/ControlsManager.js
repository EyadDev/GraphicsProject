import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import * as THREE from "three";

const moveState = { forward: false, backward: false, left: false, right: false, up: false, down: false };
const moveSpeed = 25.0;
const baseSpeed = 5;
const sideDriftSpeed = 5;
    
window.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'KeyW': moveState.forward = true; break;
        case 'KeyS': moveState.backward = true; break;
        case 'KeyA': moveState.left = true; break;
        case 'KeyD': moveState.right = true; break;
        case 'KeyE': moveState.tiltRight = true; break;
        case 'KeyQ': moveState.tiltLeft = true; break;
        case 'Space': moveState.up = true; break;
        case 'ShiftLeft': moveState.down = true; break;
    }
});

window.addEventListener('keyup', (e) => {
    switch (e.code) {
        case 'KeyW': moveState.forward = false; break;
        case 'KeyS': moveState.backward = false; break;
        case 'KeyA': moveState.left = false; break;
        case 'KeyD': moveState.right = false; break;
        case 'KeyE': moveState.tiltRight = false; break;
        case 'KeyQ': moveState.tiltLeft = false; break;
        case 'Space': moveState.up = false; break;
        case 'ShiftLeft': moveState.down = false; break;
    }
});

export function InitializeControls(camera, renderer){
    const controls = new PointerLockControls(camera, renderer.domElement);
    controls.pointerSpeed = 1.0;

    renderer.domElement.addEventListener('click', () => {
        controls.lock();
    });

    controls.addEventListener('unlock', () => {
        moveState.forward = moveState.backward = moveState.left = moveState.right = moveState.tiltRight = moveState.tiltLeft = false;
    });                        

    return controls;
}

export function UpdateMovementCamera(camera, controls, delta) {
    if (!controls.isLocked) return;

    const forwardInput = Number(moveState.forward) - Number(moveState.backward);
    const rightInput = Number(moveState.right) - Number(moveState.left);
    const upInput = Number(moveState.up) - Number(moveState.down);

    const length = Math.hypot(forwardInput, rightInput, upInput);
    
    if (length > 0) {
        controls.moveForward((forwardInput / length) * moveSpeed * delta);
        controls.moveRight((rightInput / length) * moveSpeed * delta);
        camera.position.y += (upInput/length) * moveSpeed * delta;
    }
}

export function UpdateMovement(obj, camera, controls, delta, camera_offset) {
    if (!controls.isLocked) return;

    //obj.rotation.order = 'YXZ'

    const rotationAmount = THREE.MathUtils.degToRad(45);

    const forwardInput = Number(moveState.forward) - Number(moveState.backward);
    const rightInput = Number(moveState.right) - Number(moveState.left);
    const upInput = Number(moveState.up) - Number(moveState.down);
    const tiltInput = Number(moveState.tiltRight) - Number(moveState.tiltLeft);

    const length = Math.hypot(forwardInput, rightInput, upInput, tiltInput);

    if (length > 0) {
        obj.rotateX(((-forwardInput / length) * rotationAmount * delta));
        obj.rotateZ(((rightInput / length) * rotationAmount * delta));
        obj.translateZ(((-upInput / length) * moveSpeed * delta) + baseSpeed);
        //const lateralShift = Math.sin(obj.rotation.z) * sideDriftSpeed * delta;
        obj.translateX((tiltInput / length) * sideDriftSpeed * delta);

        camera.position.x = (obj.position.x + camera_offset.x);
        camera.position.y = (obj.position.y + camera_offset.y);
        camera.position.z = (obj.position.z + camera_offset.z);
    }
}