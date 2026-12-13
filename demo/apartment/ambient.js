import * as T from 'three';
// Screen-space contact shading. Depth samples are reconstructed in camera metres.
// Only opaque surfaces write depth, so the folding glass never casts a solid band.
export function addContact(renderer){
 if(renderer.isSoftware)return;
 const render=renderer.render.bind(renderer);
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:0});
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={sceneMap:{value:target.texture},zMap:{value:target.depthTexture},projectionInv:{value:null},resolution:{value:new T.Vector2()}};
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  varying vec2 coord; uniform sampler2D sceneMap,zMap; uniform mat4 projectionInv; uniform vec2 resolution;
  vec3 unpackView(vec2 uv){
    vec4 p=projectionInv*vec4(uv*2.-1.,texture2D(zMap,uv).r*2.-1.,1.);
    return p.xyz/p.w;
  }
  void main(){
    vec3 p=unpackView(coord);
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float occ=0.;
    if(texture2D(zMap,coord).r<.99999){
      float a=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec2 dir=vec2(cos(a),sin(a));
      float size=max(3.,.34*resolution.y/(-2.*p.z*projectionInv[1][1]));
      for(int i=0;i<24;i++){
        float k=(float(i)+1.)/24.;
        vec2 uv=coord+dir*(1.25+k*k*size)/resolution;
        vec3 delta=unpackView(uv)-p;
        float d=length(delta);
        occ+=max(0.,dot(n,delta)/(d+.0001)-.10)*(1.-smoothstep(.0,.36,d));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
    }
    vec3 c=texture2D(sceneMap,coord).rgb;
    gl_FragColor=vec4(c*clamp(1.-2.4*occ/24.,.39,1.),1.);
    #include <colorspace_fragment>
  }`
 })));
 renderer.render=(s,c)=>{
   renderer.getDrawingBufferSize(uniforms.resolution.value);
   target.setSize(...uniforms.resolution.value.toArray());
   uniforms.projectionInv.value=c.projectionMatrixInverse;
   renderer.setRenderTarget(target);render(s,c);
   renderer.setRenderTarget(null);render(screen,eye);
 };
}
