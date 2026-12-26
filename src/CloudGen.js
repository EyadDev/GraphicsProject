import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const getRandomInRange = (min, max) => Math.random() * (max - min) + min;

const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
});

function makeCloud() {
    const parts = [];
    const puffCount = 3 + Math.floor(Math.random() * 3); // 3 to 5 puffs

    // Center puff
    const center = new THREE.IcosahedronGeometry(getRandomInRange(1.6, 2.2), 1);
    center.scale(1.2, 0.75, 1.0);
    parts.push(center);

    // Tightly overlapping side puffs
    for (let i = 0; i < puffCount; i++) {
        const radius = getRandomInRange(1.0, 1.6);
        const puff = new THREE.IcosahedronGeometry(radius, 1);
        puff.scale(getRandomInRange(0.9, 1.3), getRandomInRange(0.6, 0.85), getRandomInRange(0.9, 1.2));

        const angle = (i / puffCount) * Math.PI * 2 + getRandomInRange(-0.3, 0.3);
        const dist = getRandomInRange(1.1, 1.8);
        puff.translate(
            Math.cos(angle) * dist,
            getRandomInRange(-0.25, 0.25),
            Math.sin(angle) * dist * 0.65
        );
        parts.push(puff);
    }

    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    merged.computeVertexNormals();

    return new THREE.Mesh(merged, cloudMat);
}

export function CreateClouds(scene, count = 70, areaSize = 2000, minHeight = 250, maxHeight = 500) {
    const clouds = [];

    for (let i = 0; i < count; i++) {
        const cloud = makeCloud();
        const scale = getRandomInRange(8, 32);

        //cloud.receiveShadow = true;
        cloud.castShadow = true;

        cloud.position.set(
            (Math.random() - 0.5) * areaSize,
            getRandomInRange(minHeight, maxHeight),
            (Math.random() - 0.5) * areaSize
        );
        cloud.rotation.y = Math.random() * Math.PI * 2;
        cloud.scale.set(scale, scale, scale);
        cloud.userData.speed = getRandomInRange(4, 10);

        scene.add(cloud);
        clouds.push(cloud);
    }

    return clouds;
}

export function UpdateClouds(clouds, delta, cameraPos, areaSize = 2000) {
    const half = areaSize / 2;

    for (const cloud of clouds) {
        cloud.position.x += cloud.userData.speed * delta;

        if (cloud.position.x - cameraPos.x > half) cloud.position.x -= areaSize;
        if (cloud.position.x - cameraPos.x < -half) cloud.position.x += areaSize;
        if (cloud.position.z - cameraPos.z > half) cloud.position.z -= areaSize;
        if (cloud.position.z - cameraPos.z < -half) cloud.position.z += areaSize;
    }
}