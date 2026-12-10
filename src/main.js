import * as THREE from 'three';

import { CreateWaterMaterial, CreateDepthTexture } from './shaders/water/water.js';
import { CreateAmbientLight, CreateDirectionalLight, CreatePointLight, CreateObjectFromGLTF, SetSkyBox, CreatePlane, CreateCuboid, CreateCylinder, CreateSphere } from './SceneAdder.js';
import { UpdateMovement, InitializeControls } from './ControlsManager.js'

const scene = InitializeScene();
const camera = InitializeCamera(90, window.innerWidth / window.innerHeight, 0.1, 1000, new THREE.Vector3(0, 0, 3));
const renderer = InitializeRenderer(true, window.innerWidth, window.innerHeight);
const controls = InitializeControls(camera, renderer);
const clock = new THREE.Clock();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);

    const pr = renderer.getPixelRatio();
    depthTarget.setSize(window.innerWidth * pr, window.innerHeight * pr);
});

function InitializeScene(){
    return new THREE.Scene();
}

function InitializeCamera(fov = 90, aspect = 16/9, near = 0.1, far = 1000, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    camera.position.copy(position);
    camera.rotation.copy(rotation);
    return camera;
}

function InitializeRenderer(antialias = true, width = 1280, height = 720){
    const renderer = new THREE.WebGLRenderer({ antialias });
    renderer.setSize(width, height);
    document.body.appendChild(renderer.domElement);
    return renderer;
}

function animate() {
    const delta = clock.getDelta();
    UpdateMovement(camera, controls, delta);

    water.visible = false;
    renderer.setRenderTarget(depthTarget);
    renderer.clear();       
    renderer.render(scene, camera);

    water.visible = true;
    renderer.setRenderTarget(null);
    renderer.clear();       
    renderer.render(scene, camera);

    water_mat.uniforms.uTime.value += delta;
}

const pixelRatio = renderer.getPixelRatio();
const size = renderer.getSize(new THREE.Vector2()).multiplyScalar(pixelRatio);

const depthTexture = CreateDepthTexture(size);
const depthTarget = new THREE.WebGLRenderTarget(size.x, size.y, {
    depthBuffer: true,
    depthTexture,
});

const sun = new THREE.DirectionalLight(0xffffff, 5);
sun.position.set(-5, 5, -10);
scene.add(sun);

scene.add(CreateCuboid(new THREE.MeshStandardMaterial({ color: 0x0000ff }), 5, 20, 5, new THREE.Vector3(0, -5, 0)));
scene.add(CreateCylinder(new THREE.MeshStandardMaterial({ color: 0x00ff00 }), 2.5, 2.5, 20, 32, new THREE.Vector3(10, -2, 15), new THREE.Euler(2, 1, 1)));
scene.add(CreateSphere(new THREE.MeshStandardMaterial({ color: 0xff0000 }), 5, 25, 25, new THREE.Vector3(-10, -2, 15)));

const water_mat = CreateWaterMaterial(depthTarget, camera, sun);
const water = CreatePlane(water_mat, 1000, 1000, 1024, 1024, new THREE.Vector3(0, 0, 0), new THREE.Euler(0, 0, 0));
water.geometry.rotateX(-Math.PI / 2);
scene.add(water);

CreateAmbientLight(scene, 0xffffff, 1);
SetSkyBox(scene, 'models/skybox/')

renderer.setAnimationLoop(animate);

