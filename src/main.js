import * as THREE from 'three';
import { CreateAmbientLight, CreatePointLight, CreateObjectFromGLTF, SetSkyBox } from './SceneAdder.js';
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
});

function InitializeScene(){
    const newScene = new THREE.Scene();

    CreateObjectFromGLTF(newScene, 'models/boxes/scene.gltf');
    CreateAmbientLight(newScene);
    CreatePointLight(newScene, 0xffffff, 30, 100, 2, new THREE.Vector3(3, 4, 3));
    SetSkyBox(newScene, 'models/skybox/')

    return newScene;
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

    renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

