import * as THREE from 'three';

import Stats from 'three/addons/libs/stats.module.js';
import { CreateWaterMaterial, CreateDepthTexture } from './shaders/water/water.js';
import { CreateAmbientLight, CreateDirectionalLight, CreateObjectFromGLTF, SetSkyBox, CreatePlane, CreateCuboid, CreateCylinder, CreateSphere} from './SceneAdder.js';
import { UpdateMovement, InitializeControls, UpdateMovementCamera } from './ControlsManager.js'
import {InitAudio, UpdateAudio} from './AudioManager.js';
import { initializeChunkLoader, LoadChunks, BuildNextChunk, forceLoad } from './ChunkLoader.js';
import { CreateClouds, UpdateClouds } from './CloudGen.js';
import { LoadTreeModels } from './TreeGen.js';
import { setupStartUI } from './UI.js'

await LoadTreeModels();
const scene = InitializeScene();
const camera = InitializeCamera(90, window.innerWidth / window.innerHeight, 0.1, 30 * 64, new THREE.Vector3(0, 0, 3));
const renderer = InitializeRenderer(true, window.innerWidth, window.innerHeight);
const controls = InitializeControls(camera, renderer);
const clouds = CreateClouds(scene);
const clock = new THREE.Clock();
let PlaneCamera = true;
export let realisticControls = false;

setupStartUI((enableOption1, enableOption2) => {
    PlaneCamera = enableOption1;
    realisticControls = enableOption2;
    console.log(PlaneCamera);
    main()
})

async function main() {
    InitAudio(camera, PlaneCamera);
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

    const sunDir = new THREE.Vector3(-5, 5, -10).normalize();
    const sunOffset = sunDir.clone().multiplyScalar(800);
    const sun = CreateDirectionalLight(scene, 0xffffff, 5, sunOffset);

//CreateCuboid(scene, new THREE.MeshStandardMaterial({ color: 0x0000ff }), 5, 20, 5, new THREE.Vector3(0, -5, 0));
//CreateCylinder(scene, new THREE.MeshStandardMaterial({ color: 0x00ff00 }), 2.5, 2.5, 20, 32, new THREE.Vector3(10, -2, 15), new THREE.Euler(2, 1, 1));
//CreateSphere(scene, new THREE.MeshStandardMaterial({ color: 0xff0000 }), 5, 25, 25, new THREE.Vector3(-10, -2, 15));

    const plane = new THREE.Group();
    const plane_mesh = await CreateObjectFromGLTF(scene, "models/plane/plane.glb", new THREE.Vector3(0, 0, 0), new THREE.Euler(0,0,0), new THREE.Vector3(3, 3, 3));
    scene.add(plane);
    plane.add(plane_mesh)
    plane.position.copy(new THREE.Vector3(0, 400, 0)) //put it somewhere high
    const propeller = plane_mesh.getObjectByName('PropPlane_Propeller');

    let camera_offset;
    if (PlaneCamera)
    {
        camera_offset = InitializeThirdPersonCamera(camera, plane);
    }

    const radius = 16;

    const water_mat = CreateWaterMaterial(depthTarget, camera, sun, sunDir);
    const water = CreatePlane(scene, water_mat, radius * 2 * 64, radius * 2 * 64, radius * 2 * 16, radius * 2 * 16, new THREE.Vector3(0, 0, 0), new THREE.Euler(0, 0, 0));
    water.geometry.rotateX(-Math.PI / 2);

    initializeChunkLoader(radius, Date.now());
    LoadChunks(camera.position.x, camera.position.z);
    forceLoad(scene);

    setInterval(() => {
        LoadChunks(camera.position.x, camera.position.z);
    }, 1000);

    CreateAmbientLight(scene, 0xffffff, 3);

    SetSkyBox(scene, 'models/skybox/skybox2.hdr', (hdrSunDir) => {
        sunDir.copy(hdrSunDir);
        sunOffset.copy(hdrSunDir).multiplyScalar(800);
    });

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);

        const pr = renderer.getPixelRatio();
        depthTarget.setSize(window.innerWidth * pr, window.innerHeight * pr);
    });

    renderer.setAnimationLoop(animate);

    function animate() {
        stats.begin()

        const delta = clock.getDelta();
        if (!PlaneCamera) {
            UpdateMovementCamera(camera, controls, delta);
        } else {
            UpdateMovement(plane, camera, controls, delta, camera_offset, plane_mesh);
        }

        UpdateAudio(camera.position)

        UpdateClouds(clouds, delta, camera.position);

        propeller.rotateY(15 * delta); //propeller constantly moving

        const focus = PlaneCamera ? plane.position : camera.position;
        sun.target.position.copy(focus);
        sun.position.copy(focus).add(sunOffset);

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
        BuildNextChunk(scene);

        water.position.set(Math.floor(camera.position.x / 64) * 64, 0, Math.floor(camera.position.z / 64) * 64);
        water_mat.uniforms.uTime.value += delta;
    }
}
// --- functions declaration ---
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.5;
    document.body.appendChild(renderer.domElement);
    return renderer;
}

function InitializeThirdPersonCamera(camera, plane) {

    const offset = new THREE.Vector3(0, 45, 45);
    camera.position.copy(plane.position).add(offset);

    camera.lookAt(plane.position);

    return new THREE.Vector3(0, 0, offset.length());
}