import * as T from 'three'
import { at } from '../game/camera'
import { bayer, random } from './art'

export function fireflies() {
  const initial = [[105,7,20],[75,64,9],[131,132,22],[136,157,14],[143,162,10],[311,127,9],
    [342,76,6],[345,3,4],[127,293,5],[215,431,7],[203,396,6],[30,23,4],[285,250,4]]
  const rng = random(53)
  while (initial.length < 25) initial.push([rng()*360,rng()*500,3+rng()*6])
  const pos = initial.map(([x,y]) => at(x,y,-6 + rng()*8))
  const geo = new T.BufferGeometry().setFromPoints(pos)
  geo.setAttribute('diameter',new T.Float32BufferAttribute(initial.map(p=>p[2]),1))
  const mat = new T.ShaderMaterial({
    uniforms: { time:{value:0}, zoom:{value:1} },
    vertexShader: `
      attribute float diameter;
      uniform float time,zoom;
      varying float power;
      void main() {
        float id = float(gl_VertexID);
        float phase = time * (.48 + .25*sin(id)) + id;
        vec3 p = position + vec3(.92*(sin(phase)-sin(id)),.53*(cos(phase)-cos(id)),.12*sin(phase));
        power = .65+.35*cos(id*.6 + time);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        gl_PointSize = diameter * zoom;
      }`,
    fragmentShader:bayer+`
      varying float power;
      void main() {
        float r = distance(gl_PointCoord,vec2(.5))*2.;
        if(r > 1.) discard;
        if(r < .175) gl_FragColor = vec4(.93,1.,1.,1.);
        else {
          if(pattern() > pow(1.-r,2.)*power) discard;
          gl_FragColor = vec4(vec3(.31,.44,.55)*(1.-r),1.);
        }
      }`,
    depthWrite:false, transparent:true, blending:T.AdditiveBlending
  })
  return new T.Points(geo,mat)
}
