import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import * as THREE from "three";
import { realisticControls } from './main.js'

const moveState = { forward: false, backward: false, left: false, right: false, up: false, down: false};
const moveSpeed = 75;
const baseSpeed = 55;
const minSpeedMod = -15;
const maxSpeedMod = 35;
const sideDriftSpeed = 0.5;
let bankAngle = 0;
let pitch = 0;
let yaw = 0;
const orientation = new THREE.Euler(0, 0, 0, 'YXZ');
const WorldUp = new THREE.Vector3(0, 1, 0)
const rotated_offset = new THREE.Vector3();
let wheelY = 0;
let acc = 0;
let thrust = 0;
    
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

window.addEventListener('wheel', (e) => {
    wheelY = -THREE.MathUtils.clamp(e.deltaY, -1, 1);
})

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

export function UpdateMovement(obj, camera, controls, delta, camera_offset, visual_mesh) {
    if (!realisticControls)
    {
        if (!controls.isLocked) return;

        const rotationAmount = THREE.MathUtils.degToRad(60);

        const forwardInput = Number(moveState.forward) - Number(moveState.backward);
        const rightInput = Number(moveState.right) - Number(moveState.left);
        const upInput = Number(moveState.up) - Number(moveState.down);

        const length = Math.hypot(forwardInput, rightInput, upInput);

        if (length > 0) {
            pitch = THREE.MathUtils.clamp(pitch + (-forwardInput / length) * rotationAmount * delta, -Math.PI / 4, Math.PI / 4);

            bankAngle = THREE.MathUtils.clamp(bankAngle + (rightInput / length) * rotationAmount * delta, -Math.PI / 2, Math.PI / 2);
        }

        if(Math.abs(rightInput) < 1e-6){
            const step = 1 * delta;
            if (Math.abs(bankAngle) <= step)
                bankAngle = 0;
            else
                bankAngle -= Math.sign(bankAngle) * step;
        }

        if(Math.abs(forwardInput) < 1e-6){
            const step = 1 * delta;
            if (Math.abs(pitch) <= step)
                pitch = 0;
            else
                pitch -= Math.sign(pitch) * step;
        }

        yaw -= Math.sin(bankAngle) * sideDriftSpeed * delta;

        orientation.set(pitch, yaw, 0);
        obj.quaternion.setFromEuler(orientation);
        visual_mesh.rotation.set(0, 0, bankAngle);

        let speed = baseSpeed;

        if (length > 0) {
            speed += THREE.MathUtils.clamp((-upInput / length) * moveSpeed, minSpeedMod, maxSpeedMod);
        }

        obj.translateZ(speed * delta);

        rotated_offset.copy(camera_offset).applyQuaternion(camera.quaternion);
        camera.position.copy(obj.position).add(rotated_offset);
    } else {
        if (!controls.isLocked) return;

        const rotationAmount = THREE.MathUtils.degToRad(45);

        const forwardInput = Number(moveState.forward) - Number(moveState.backward);
        const rightInput = Number(moveState.right) - Number(moveState.left);
        const upInput = Number(moveState.up) - Number(moveState.down);

        const length = Math.hypot(forwardInput, rightInput, upInput);

        obj.rotateOnWorldAxis(WorldUp, -Math.sin(bankAngle) * sideDriftSpeed * delta);

        thrust = THREE.MathUtils.clamp(thrust + wheelY, -100, 100)

        acc += thrust * 0.0001

        console.log(`Acc: ${acc}, Thrust ${thrust}, WheelY ${wheelY}`)

        obj.translateZ(baseSpeed * delta + (baseSpeed * delta * acc));

        if (length > 0) {
            obj.rotateX((-forwardInput / length) * rotationAmount * delta);

            bankAngle = THREE.MathUtils.clamp(bankAngle + (rightInput / length) * rotationAmount * delta, -Math.PI / 2, Math.PI / 2);
            obj.rotateZ((rightInput / length) * rotationAmount * delta);

            const clampedSpeed = THREE.MathUtils.clamp((-upInput / length) * moveSpeed, minSpeedMod, maxSpeedMod);
            obj.translateZ(clampedSpeed * delta);
        }

        rotated_offset.copy(camera_offset).applyQuaternion(camera.quaternion);
        camera.position.copy(obj.position).add(rotated_offset);
    }
}
