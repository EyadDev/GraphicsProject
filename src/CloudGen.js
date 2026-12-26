import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; //combines multiple geometries into one single mesh/draw call

const getRandomInRange = (min, max) => Math.random() * (max - min) + min; //helper to pick a random float between min and max

const cloudMat = new THREE.MeshLambertMaterial({ //shared by every cloud so we don't allocate 70 duplicate materials
    color: 0xffffff,
    flatShading: true, //gives that chunky low-poly faceted look
});

function makeCloud() {
    const parts = []; //temporary array holding all the puff geometries for this one cloud
    const puffCount = 3 + Math.floor(Math.random() * 3); //3 to 5 side puffs

    // Center puff
    const center = new THREE.IcosahedronGeometry(getRandomInRange(1.6, 2.2), 1); //low-poly sphere (detail 1)
    center.scale(1.2, 0.75, 1.0); //squash it vertically so it looks like a cloud instead of a ball
    parts.push(center);

    // Tightly overlapping side puffs
    for (let i = 0; i < puffCount; i++) {
        const radius = getRandomInRange(1.0, 1.6);
        const puff = new THREE.IcosahedronGeometry(radius, 1);
        puff.scale(getRandomInRange(0.9, 1.3), getRandomInRange(0.6, 0.85), getRandomInRange(0.9, 1.2)); //random squash/stretch per puff

        const angle = (i / puffCount) * Math.PI * 2 + getRandomInRange(-0.3, 0.3); //spread puffs evenly around a circle, with a bit of jitter
        const dist = getRandomInRange(1.1, 1.8); //how far out from the center puff it sits
        puff.translate(
            Math.cos(angle) * dist,
            getRandomInRange(-0.25, 0.25), //slight vertical offset
            Math.sin(angle) * dist * 0.65 //multiply by 0.65 to make the cloud wider than it is deep
        );
        parts.push(puff);
    }

    const merged = mergeGeometries(parts); //glue all puffs into one single geometry
    parts.forEach((p) => p.dispose()); //free the old unmerged puff geometries from memory
    merged.computeVertexNormals(); //recalculate normals so lighting hits the facets properly

    return new THREE.Mesh(merged, cloudMat);
}

export function CreateClouds(scene, count = 70, areaSize = 2000, minHeight = 250, maxHeight = 500) {
    const clouds = []; //tracks all spawned clouds so UpdateClouds can move them

    for (let i = 0; i < count; i++) {
        const cloud = makeCloud();
        const scale = getRandomInRange(8, 32); //random overall cloud size

        //cloud.receiveShadow = true;
        cloud.castShadow = true; //let clouds cast shadows onto the terrain below

        cloud.position.set(
            (Math.random() - 0.5) * areaSize, //random X centered around 0
            getRandomInRange(minHeight, maxHeight), //random altitude
            (Math.random() - 0.5) * areaSize //random Z centered around 0
        );
        cloud.rotation.y = Math.random() * Math.PI * 2; //random spin so shapes don't look repetitive
        cloud.scale.set(scale, scale, scale);
        cloud.userData.speed = getRandomInRange(4, 10); //each cloud drifts at its own speed

        scene.add(cloud);
        clouds.push(cloud);
    }

    return clouds;
}

export function UpdateClouds(clouds, delta, cameraPos, areaSize = 2000) {
    const half = areaSize / 2; //boundary distance from the camera

    for (const cloud of clouds) {
        cloud.position.x += cloud.userData.speed * delta; //drift sideways based on frame time (delta)

        //wrap clouds back to the opposite side when they fall too far behind/away from the camera (infinite cloud box)
        if (cloud.position.x - cameraPos.x > half) cloud.position.x -= areaSize;
        if (cloud.position.x - cameraPos.x < -half) cloud.position.x += areaSize;
        if (cloud.position.z - cameraPos.z > half) cloud.position.z -= areaSize;
        if (cloud.position.z - cameraPos.z < -half) cloud.position.z += areaSize;
    }
}