import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import * as THREE from "three";

const moveState = { forward: false, backward: false, left: false, right: false, up: false, down: false};
const moveSpeed = 75;
const baseSpeed = 55;
const minSpeedMod = -15;
const maxSpeedMod = 35;
const sideDriftSpeed = 35;
let bankAngle = 0;
const driftDir = new THREE.Vector3();
    
window.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'KeyW': moveState.forward = true; break;
        case 'KeyS': moveState.backward = true; break;
        case 'KeyA': moveState.left = true; break;
        case 'KeyD': moveState.right = true; break;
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
        moveState.forward = moveState.backward = moveState.left = moveState.right = moveState.up = moveState.down = false;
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

    const rotationAmount = THREE.MathUtils.degToRad(45);

    const forwardInput = Number(moveState.forward) - Number(moveState.backward);
    const rightInput = Number(moveState.right) - Number(moveState.left);
    const upInput = Number(moveState.up) - Number(moveState.down);

    const length = Math.hypot(forwardInput, rightInput, upInput);

    obj.translateZ(baseSpeed * delta);

    driftDir.set(-1, 0, 0).applyQuaternion(obj.quaternion);
    driftDir.y = 0;
    if (driftDir.lengthSq() > 0) {
        driftDir.normalize();
        obj.position.addScaledVector(driftDir, bankAngle * sideDriftSpeed * delta);
    }

    if (length > 0) {
        obj.rotateX((-forwardInput / length) * rotationAmount * delta);

        bankAngle += (rightInput / length) * rotationAmount * delta;
        obj.rotateZ((rightInput / length) * rotationAmount * delta);

        const clampedSpeed = THREE.MathUtils.clamp((-upInput / length) * moveSpeed, minSpeedMod, maxSpeedMod);
        obj.translateZ(clampedSpeed * delta);

        console.log(moveState);
    }

    camera.position.x = obj.position.x + camera_offset.x;
    camera.position.y = obj.position.y + camera_offset.y;
    camera.position.z = obj.position.z + camera_offset.z;
}
