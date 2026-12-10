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

export function CreatePlane(material, width = 10, height = 10, widthSegments = 10, heightSegments = 10, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
    const plane = new THREE.Mesh(geometry, material);
    plane.position.copy(position);
    plane.rotation.copy(rotation);

    return plane;
}

export function CreateCuboid(material, width = 1, height = 1, depth = 1, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const cuboid = new THREE.Mesh(geometry, material);
    cuboid.position.copy(position);
    cuboid.rotation.copy(rotation);

    return cuboid;
}

export function CreateSphere(material, radius = 1, widthSegments = 10, heightSegments = 10, position = new THREE.Vector3(0, 0, 0)){
    const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.copy(position);

    return sphere;
}

export function CreateCylinder(material, radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 8, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    const cylinder = new THREE.Mesh(geometry, material);
    cylinder.position.copy(position);
    cylinder.rotation.copy(rotation);

    return cylinder;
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

export function CreateDirectionalLight(scene, color = 0xffffff, intensity = 1, position = new THREE.Vector3(0, 0, 0), target = new THREE.Vector3(0, 0, 0)){
    const dirLight = new THREE.DirectionalLight(color, intensity);
    dirLight.position.copy(position);
    scene.add(dirLight);

    dirLight.target.position.copy(target);
    scene.add(dirLight.target);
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
