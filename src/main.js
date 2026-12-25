import * as THREE from 'three';

import Stats from 'three/addons/libs/stats.module.js';
import { CreateWaterMaterial, CreateDepthTexture } from './shaders/water/water.js';
import { CreateAmbientLight, CreateDirectionalLight, CreatePointLight, CreateObjectFromGLTF, SetSkyBox, CreatePlane, CreateCuboid, CreateCylinder, CreateSphere} from './SceneAdder.js';
import { CreateTerrain } from './TerrainGen.js';
import { UpdateMovement, InitializeControls, UpdateMovementCamera } from './ControlsManager.js'
import { InitAudio } from './AudioManager.js';
import { initializeChunkLoader, LoadChunks, BuildNextChunk } from './ChunkLoader.js';
import { CreateClouds, UpdateClouds } from './CloudGen.js';
import { LoadTreeModels } from './TreeGen.js';

await LoadTreeModels();
const scene = InitializeScene();
const camera = InitializeCamera(90, window.innerWidth / window.innerHeight, 0.1, 30 * 64, new THREE.Vector3(0, 0, 3));
const renderer = InitializeRenderer(true, window.innerWidth, window.innerHeight);
const controls = InitializeControls(camera, renderer);
const clouds = CreateClouds(scene);
const clock = new THREE.Clock();
InitAudio(camera);
const ThirdPersonCamera = true;

const stats = new Stats();
stats.showPanel(0);
document.body.appendChild(stats.domElement);

const pixelRatio = renderer.getPixelRatio();
const size = renderer.getSize(new THREE.Vector2()).multiplyScalar(pixelRatio);

const depthTexture = CreateDepthTexture(size);
const depthTarget = new THREE.WebGLRenderTarget(size.x, size.y, {
    depthBuffer: true,
    depthTexture,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const sunDir = new THREE.Vector3(-5, 5, -10).normalize();
const sunOffset = sunDir.clone().multiplyScalar(800);
const sun = CreateDirectionalLight(scene, 0xffffff, 5, sunOffset);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);

const d = 400;
sun.shadow.camera.left = -d;
sun.shadow.camera.right = d;
sun.shadow.camera.top = d;
sun.shadow.camera.bottom = -d;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 2000;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.05;

<<<<<<< HEAD
CreateCuboid(scene, new THREE.MeshStandardMaterial({ color: 0x0000ff }), 5, 20, 5, new THREE.Vector3(0, -5, 0));
CreateCylinder(scene, new THREE.MeshStandardMaterial({ color: 0x00ff00 }), 2.5, 2.5, 20, 32, new THREE.Vector3(10, -2, 15), new THREE.Euler(2, 1, 1));
CreateSphere(scene, new THREE.MeshStandardMaterial({ color: 0xff0000 }), 5, 25, 25, new THREE.Vector3(-10, -2, 15));

const plane = new THREE.Group();
const plane_mesh = await CreateObjectFromGLTF(scene, "models/plane/plane.glb", new THREE.Vector3(0, 0, 0), new THREE.Euler(0,0,0), new THREE.Vector3(3, 3, 3));
scene.add(plane);
plane.add(plane_mesh)
const propeller = plane_mesh.getObjectByName('PropPlane_Propeller');
=======
const plane = await CreateObjectFromGLTF(scene, "models/plane/plane.glb", new THREE.Vector3(0, 300, 0), new THREE.Vector3(0,0,0), new THREE.Vector3(3, 3, 3));
const propeller = plane.getObjectByName('PropPlane_Propeller');
>>>>>>> 251bd108875f27ec9b17c73587d6b274f4729dff

let camera_offset;
if (ThirdPersonCamera)
{
    camera_offset = InitializeThirdPersonCamera(camera, plane);
}

const radius = 16;

const water_mat = CreateWaterMaterial(depthTarget, camera, sun, sunDir);
const water = CreatePlane(scene, water_mat, radius * 2 * 64, radius * 2 * 64, radius * 2 * 64, radius * 2 * 64, new THREE.Vector3(0, 0, 0), new THREE.Euler(0, 0, 0));
water.geometry.rotateX(-Math.PI / 2);

initializeChunkLoader(radius, Date.now());

setInterval(() => {
    LoadChunks(camera.position.x, camera.position.z);  
}, 1000); 

CreateAmbientLight(scene, 0xffffff, 0.6);

SetSkyBox(scene, 'models/skybox/skybox.hdr', (hdrSunDir) => {
    sunDir.copy(hdrSunDir);
    sunOffset.copy(hdrSunDir).multiplyScalar(800);
});

renderer.setAnimationLoop(animate);

// --- functions declaration ---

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
    const renderer = new THREE.WebGLRenderer({ antialias, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    document.body.appendChild(renderer.domElement);
    return renderer;
}

function animate() {
    stats.begin()

    const delta = clock.getDelta();
    if (!ThirdPersonCamera) {
        UpdateMovementCamera(camera, controls, delta);
    } else {
        UpdateMovement(plane, camera, controls, delta, camera_offset, plane_mesh);
    }

    UpdateClouds(clouds, delta, camera.position);

    propeller.rotateY(15 * delta);

    const focus = ThirdPersonCamera ? plane.position : camera.position;
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(sunOffset);
    sun.target.updateMatrixWorld();

    renderer.shadowMap.autoUpdate = false;

    water.visible = false;
    renderer.setRenderTarget(depthTarget);
    renderer.clear();       
    renderer.render(scene, camera);

    renderer.shadowMap.autoUpdate = true;

    water.visible = true;
    renderer.setRenderTarget(null);
    renderer.clear();       
    renderer.render(scene, camera);

    stats.end()
    for(let i = 0; i < 2; i++)
        BuildNextChunk(scene);

    water.position.set(camera.position.x, 0, camera.position.z);
    water_mat.uniforms.uTime.value += delta;
}

function InitializeThirdPersonCamera(camera, plane) {

    const offset = new THREE.Vector3(0, 45, 45);
    camera.position.copy(plane.position).add(offset);

    camera.lookAt(plane.position);

    return new THREE.Vector3(0, 0, offset.length());
}