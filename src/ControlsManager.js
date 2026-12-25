import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'

const moveState = { forward: false, backward: false, left: false, right: false, up: false, down: false };
const moveSpeed = 100.0;
    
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
        moveState.forward = moveState.backward = moveState.left = moveState.right = false;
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

    camera.position.x = obj.position.x + camera_offset.x;
    camera.position.y = obj.position.y + camera_offset.y;
    camera.position.z = obj.position.z + camera_offset.z;

    const forwardInput = Number(moveState.forward) - Number(moveState.backward);
    const rightInput = Number(moveState.right) - Number(moveState.left);
    const upInput = Number(moveState.up) - Number(moveState.down);

    const length = Math.hypot(forwardInput, rightInput, upInput);

    if (length > 0) {
        obj.position.x += ((forwardInput / length) * moveSpeed * delta);
        obj.position.y += ((rightInput / length) * moveSpeed * delta);
        obj.position.y += (upInput / length) * moveSpeed * delta;
    }
}