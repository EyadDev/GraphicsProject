import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
    
const loader = new GLTFLoader();

export function CreateObjectFromGLTF(scene, path, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0), scale = new THREE.Vector3(1, 1, 1)){
    loader.load(path, (gltf) => {
        const obj = gltf.scene;
        obj.position.copy(position);
        obj.rotation.copy(rotation);
        obj.scale.copy(scale); 
        scene.add(obj);
    }, undefined, (error) => {
        console.error('An error happened while loading the model:', error);
    });
}

export function CreateAmbientLight(scene, color = 0xffffff, intensity = 1){
    const ambientLight = new THREE.AmbientLight(color, intensity);
    scene.add(ambientLight);
}

export function CreatePointLight(scene, color = 0xffffff, intensity = 1, distance = 100, decay = 2, position = new THREE.Vector3(0, 0, 0)){
    const pointLight = new THREE.PointLight(color, intensity, distance, decay);
    pointLight.position.copy(position);
    scene.add(pointLight);
}

export function SetSkyBox(scene, path){
    const loader = new THREE.CubeTextureLoader();
    loader.setPath(path); 

    const skyboxTexture = loader.load([
    'px.bmp', // Positive X (Right)
    'nx.bmp', // Negative X (Left)
    'py.bmp', // Positive Y (Top)
    'ny.bmp', // Negative Y (Bottom)
    'pz.bmp', // Positive Z (Front)
    'nz.bmp'  // Negative Z (Back)
    ]);

    scene.background = skyboxTexture;
}
