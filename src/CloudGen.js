// --shader i found on internet--

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const getRandomInRange = (min, max) => Math.random() * (max - min) + min;
const map = (val, smin, smax, emin, emax) => (emax - emin) * (val - smin) / (smax - smin) + emin;

function jitter(geo, amount) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(
            i,
            pos.getX(i) + map(Math.random(), 0, 1, -amount, amount),
            pos.getY(i) + map(Math.random(), 0, 1, -amount, amount),
            pos.getZ(i) + map(Math.random(), 0, 1, -amount, amount)
        );
    }
}

function chopBottom(geo, bottom) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) < bottom) {
            pos.setY(i, bottom);
        }
    }
}

function createTuft(baseCloudSize, tuftSize, farSide) {
    const tuft = new THREE.SphereGeometry(tuftSize, 8, 8);

    const minOffset = tuftSize * 0.4;
    const maxOffset = tuftSize;
    const offset = getRandomInRange(minOffset, maxOffset);
    const xPos = (baseCloudSize * 2 - (baseCloudSize - tuftSize) - offset) * (farSide ? -1 : 1);

    const zOffset = getRandomInRange(tuftSize * 0.4, tuftSize * 0.6);
    const zPos = Math.random() >= 0.5 ? zOffset : -zOffset;

    tuft.translate(xPos, 0, zPos);
    return tuft;
}

const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
});

function makeCloud() {
    const numTufts = 2;
    const minCloudSize = 1.2;
    const maxCloudSize = 2.2;

    const baseCloudSize = getRandomInRange(minCloudSize, maxCloudSize);
    const parts = [new THREE.SphereGeometry(baseCloudSize, 8, 8)];

    for (let i = 0; i < numTufts; i++) {
        const tuftSize = getRandomInRange(minCloudSize, baseCloudSize * 0.6);
        parts.push(createTuft(baseCloudSize, tuftSize, i % 2 !== 0));
    }

    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());

    jitter(merged, 0.2);
    chopBottom(merged, -0.4);
    merged.computeVertexNormals();

    return new THREE.Mesh(merged, cloudMat);
}

export function CreateClouds(scene, count = 60, areaSize = 2000, minHeight = 140, maxHeight = 240) {
    const clouds = [];

    for (let i = 0; i < count; i++) {
        const cloud = makeCloud();
        const scale = getRandomInRange(8, 18); // scaled up to match your terrain chunks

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