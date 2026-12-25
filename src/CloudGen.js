import * as THREE from 'three';

const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
});

const puffGeo = new THREE.SphereGeometry(1, 7, 6);

export function CreateClouds(scene, count = 35, areaSize = 1600, minHeight = 140, maxHeight = 260) {
    const clouds = [];

    for (let i = 0; i < count; i++) {
        const cluster = new THREE.Group();
        const puffCount = 3 + Math.floor(Math.random() * 4);

        for (let p = 0; p < puffCount; p++) {
            const puff = new THREE.Mesh(puffGeo, cloudMat);
            const sx = 18 + Math.random() * 25;
            const sy = 6 + Math.random() * 8;
            const sz = 14 + Math.random() * 20;

            puff.scale.set(sx, sy, sz);
            puff.position.set(
                (Math.random() - 0.5) * 40,
                (Math.random() - 0.5) * 6,
                (Math.random() - 0.5) * 25
            );
            cluster.add(puff);
        }

        cluster.position.set(
            (Math.random() - 0.5) * areaSize,
            minHeight + Math.random() * (maxHeight - minHeight),
            (Math.random() - 0.5) * areaSize
        );

        cluster.userData.speed = 6 + Math.random() * 10;
        scene.add(cluster);
        clouds.push(cluster);
    }

    return clouds;
}

export function UpdateClouds(clouds, delta, cameraPos, areaSize = 1600) {
    const half = areaSize / 2;

    for (const cloud of clouds) {
        cloud.position.x += cloud.userData.speed * delta;

        // wrap the camera so clouds are always nearby
        if (cloud.position.x - cameraPos.x > half) cloud.position.x -= areaSize;
        if (cloud.position.x - cameraPos.x < -half) cloud.position.x += areaSize;
        if (cloud.position.z - cameraPos.z > half) cloud.position.z -= areaSize;
        if (cloud.position.z - cameraPos.z < -half) cloud.position.z += areaSize;
    }
}