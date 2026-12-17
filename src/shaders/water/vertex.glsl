varying vec4 vClipPosition;
varying vec3 vViewPosition;
varying vec3 world_vert;
varying float wave_height;
varying vec3 vertex_normal_world;

uniform float uTime;

uniform float uSeaHeight;
uniform float uSeaChoppy;
uniform float uSeaSpeed;
uniform float uSeaFreq;

uniform int uIterGeometry;
uniform int uIterFragment;
uniform mat2 uOctaveM;


float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(p)) * uvec2(1597334677u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334677u;
    return float(n) * (1.0 / 4294967295.0);
}

float noise(in vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return -1.0 + 2.0 * mix(mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
                            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float sea_octave(vec2 uv, float choppy) {
    uv += noise(uv);
    vec2 wv = 1.0 - abs(sin(uv));
    vec2 swv = abs(cos(uv));
    wv = mix(wv, swv, wv);
    return pow(1.0 - pow(wv.x * wv.y, 0.65), choppy);
}

float map(vec3 p, float time) {
    float freq = uSeaFreq;
    float amp = uSeaHeight;
    float choppy = uSeaChoppy;
    vec2 uv = p.xz;
    uv.x *= 0.75;
    float h = 0.0;
    for (int i = 0; i < uIterGeometry; i++) {
        float d = sea_octave((uv + time * uSeaSpeed) * freq, choppy);
        d += sea_octave((uv - time * uSeaSpeed) * freq, choppy);
        h += d * amp;
        uv *= uOctaveM;
        freq *= 1.9;
        amp *= 0.22;
        choppy = mix(choppy, 1.0, 0.2);
    }
    return p.y - h;
}

void main() {
    vec3 transformed = position;
    vec3 world_pos = (modelMatrix * vec4(transformed, 1.0)).xyz;

    // displacement
    wave_height = -map(world_pos, uTime);
    transformed.y = wave_height;

    // normal
    float eps = 0.1;
    float h_x = -map(world_pos + vec3(eps, 0.0, 0.0), uTime);
    float h_z = -map(world_pos + vec3(0.0, 0.0, eps), uTime);
    vertex_normal_world = normalize(vec3(wave_height - h_x, eps, wave_height - h_z));

    // transforms, all from the displaced vertex
    vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
    vec4 mvPosition = viewMatrix * worldPosition;

    world_vert = worldPosition.xyz;
    vViewPosition = mvPosition.xyz;
    vClipPosition = projectionMatrix * mvPosition;
    gl_Position = vClipPosition;
}