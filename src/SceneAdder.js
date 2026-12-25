import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const loader = new GLTFLoader();

export async function CreateObjectFromGLTF(scene, path, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0), scale = new THREE.Vector3(1, 1, 1)) {
    try {
        const gltf = await loader.loadAsync(path, (progress) => {
            if (progress.total > 0) {
                console.log(`${(progress.loaded / progress.total) * 100}% loaded`);
            }
        });

        const obj = gltf.scene;

        obj.traverse((child) => {
            console.log(child.name, child.type);
        });

        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());

        obj.position.sub(center);

        const pivotGroup = new THREE.Group();
        pivotGroup.add(obj);

        pivotGroup.position.copy(position);
        pivotGroup.rotation.copy(rotation);
        pivotGroup.scale.copy(scale);
        scene.add(pivotGroup);

        return pivotGroup;
    } catch (error) {
        console.error('An error happened while loading the model:', error);
        return null;
    }
}


export function CreatePlane(scene, material, width = 10, height = 10, widthSegments = 10, heightSegments = 10, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
    const plane = new THREE.Mesh(geometry, material);
    plane.position.copy(position);
    plane.rotation.copy(rotation);
    scene.add(plane);

    return plane;
}

export function CreateCuboid(scene, material, width = 1, height = 1, depth = 1, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const cuboid = new THREE.Mesh(geometry, material);
    cuboid.position.copy(position);
    cuboid.rotation.copy(rotation);
    scene.add(cuboid);

    return cuboid;
}

export function CreateSphere(scene, material, radius = 1, widthSegments = 10, heightSegments = 10, position = new THREE.Vector3(0, 0, 0)){
    const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.copy(position);
    scene.add(sphere);

    return sphere;
}

export function CreateCylinder(scene, material, radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 8, position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)){
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    const cylinder = new THREE.Mesh(geometry, material);
    cylinder.position.copy(position);
    cylinder.rotation.copy(rotation);
    scene.add(cylinder);

    return cylinder;
}

export function CreateAmbientLight(scene, color = 0xffffff, intensity = 1){
    const ambientLight = new THREE.AmbientLight(color, intensity);
    scene.add(ambientLight);

    return ambientLight;
}

export function CreatePointLight(scene, color = 0xffffff, intensity = 1, distance = 100, decay = 2, position = new THREE.Vector3(0, 0, 0)){
    const pointLight = new THREE.PointLight(color, intensity, distance, decay);
    pointLight.position.copy(position);
    scene.add(pointLight);

    return pointLight;
}

export function CreateDirectionalLight(scene, color = 0xffffff, intensity = 1, position = new THREE.Vector3(0, 0, 0), target = new THREE.Vector3(0, 0, 0)){
    const dirLight = new THREE.DirectionalLight(color, intensity);
    dirLight.position.copy(position);
    scene.add(dirLight);

    dirLight.target.position.copy(target);
    scene.add(dirLight.target);

    return dirLight;
}

export function SetSkyBox(scene, path){
    const loader = new RGBELoader();
    loader.load(path, (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        scene.background = texture;

        scene.environment = texture;
    }, onload => {}, onerror => {});
}
