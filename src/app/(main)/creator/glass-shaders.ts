export const vertexShader = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

// A rounded solid is traced in object space. Its surface refracts the local
// headline texture independently for red, green and blue wavelengths.
export const fragmentShader = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uBackdrop;
uniform vec2 uRotation;
uniform float uAspect;

mat3 rotation() {
  float x = uRotation.x, y = uRotation.y, z = 0.16;
  mat3 rx = mat3(1.,0.,0., 0.,cos(x),sin(x), 0.,-sin(x),cos(x));
  mat3 ry = mat3(cos(y),0.,-sin(y), 0.,1.,0., sin(y),0.,cos(y));
  mat3 rz = mat3(cos(z),sin(z),0., -sin(z),cos(z),0., 0.,0.,1.);
  return ry * rx * rz;
}
float solid(vec3 p) {
  vec3 q = abs(p) - vec3(0.66, 0.78, 0.60);
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - 0.10;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.001, 0.);
  return normalize(vec3(solid(p+e.xyy)-solid(p-e.xyy),
                        solid(p+e.yxy)-solid(p-e.yxy),
                        solid(p+e.yyx)-solid(p-e.yyx)));
}
void main() {
  vec3 background = texture(uBackdrop, vUv).rgb;
  mat3 model = rotation();
  mat3 inverseModel = transpose(model);
  vec3 origin = inverseModel * vec3(0., 0., 4.8);
  vec3 worldRay = normalize(vec3((vUv - vec2(0.51, 0.50)) * vec2(uAspect, 1.) * 2., -2.7));
  vec3 ray = inverseModel * worldRay;
  // Skip pixels outside the bounding sphere before tracing the rounded edges.
  float projection = dot(origin, ray);
  float discriminant = projection * projection - dot(origin, origin) + 1.8;
  if (discriminant < 0.) { outColor = vec4(background, 1.); return; }
  float distance = max(0., -projection - sqrt(discriminant));
  vec3 p = origin + distance * ray;
  float surface = 1.;
  for (int step = 0; step < 48; step++) {
    p = origin + distance * ray;
    surface = solid(p);
    if (surface < 0.001 || distance > 7.) break;
    distance += surface;
  }
  if (surface > 0.003) { outColor = vec4(background, 1.); return; }
  vec3 localNormal = normalAt(p);
  vec3 normal = normalize(model * localNormal);
  vec3 insideRay = refract(ray, localNormal, 1. / 1.2);
  vec3 exitPoint = p + insideRay * 0.02;
  for (int step = 0; step < 32; step++) {
    float interior = -solid(exitPoint);
    if (interior < 0.001) break;
    exitPoint += insideRay * max(interior, 0.002);
  }
  vec3 exitNormal = normalize(model * normalAt(exitPoint));
  float thickness = length(exitPoint - p);
  vec3 redRay = refract(worldRay, normal, 1. / 1.17);
  vec3 greenRay = refract(worldRay, normal, 1. / 1.20);
  vec3 blueRay = refract(worldRay, normal, 1. / 1.23);
  vec2 ratio = vec2(1. / uAspect, 1.);
  vec2 backside = exitNormal.xy * ratio * thickness * 0.07;
  vec2 redUv = vUv + (redRay.xy - worldRay.xy) * ratio * 0.32 + backside;
  vec2 greenUv = vUv + (greenRay.xy - worldRay.xy) * ratio * 0.32 + backside;
  vec2 blueUv = vUv + (blueRay.xy - worldRay.xy) * ratio * 0.32 + backside;
  vec3 glass = vec3(0.);
  for (int sampleIndex = 0; sampleIndex < 7; sampleIndex++) {
    float spread = (float(sampleIndex) / 6. - 0.5) * 0.024;
    vec2 shift = normal.xy * ratio * spread;
    glass += vec3(texture(uBackdrop, redUv + shift).r,
                  texture(uBackdrop, greenUv + shift).g,
                  texture(uBackdrop, blueUv + shift).b);
  }
  glass /= 7.;
  float facing = max(dot(-worldRay, normal), 0.);
  float fresnel = 0.035 + 0.65 * pow(1. - facing, 4.);
  vec3 reflection = reflect(worldRay, normal);
  // Broad studio panels give the bevels coherent highlights as the solid turns.
  float panel = pow(max(dot(reflection, normalize(vec3(-1., 1.8, 2.))), 0.), 30.);
  float rim = pow(max(dot(reflection, normalize(vec3(1.8, 0.4, 1.))), 0.), 60.);
  glass = glass * 0.94 + vec3(0.015,0.018,0.026);
  float backReflection = pow(1. - abs(dot(worldRay, exitNormal)), 3.);
  glass += backReflection * vec3(0.08,0.09,0.11);
  glass += fresnel * vec3(0.62,0.66,0.74) + panel * vec3(0.8,0.86,1.) + rim * 0.65;
  outColor = vec4(glass, 1.);
}`;
