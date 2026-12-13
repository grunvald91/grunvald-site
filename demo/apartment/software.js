import * as T from 'three';
/* Draw a low-cost solid preview if WebGL2 is disabled. Geometry and camera stay the same. */
export function softwareRenderer(){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:false});
 if(!ctx)throw new Error('Canvas 2D недоступен');
 const vp=new T.Matrix4(),mv=new T.Matrix4(),nc=new T.Matrix3(),n=new T.Vector3(),v=new T.Vector4(),faces=[],cache=new WeakMap();
 const maps=new WeakMap();
 const illum=new T.Vector3(.32,.85,.39).normalize();let image,depth;
 function pixels(tex,full){
  if(!tex?.image?.width||!tex.image.height)return null;
  if(maps.has(tex))return maps.get(tex);
  if(tex.image.data instanceof Uint8Array&&tex.image.data.length===tex.image.width*tex.image.height*4){
   const item={levels:[{w:tex.image.width,h:tex.image.height,px:tex.image.data}],flip:tex.flipY,clamp:true};
   maps.set(tex,item);return item;
  }
  try{
   const c=document.createElement('canvas'),h=c.getContext('2d',{willReadFrequently:true});
   const levels=[];
   for(let i=0;i<=(full?2:0);i++){
    const w=full?Math.max(1,tex.image.width>>i):Math.min(192,tex.image.width),z=full?Math.max(1,tex.image.height>>i):Math.min(192,tex.image.height);
    c.width=w;c.height=z;h.imageSmoothingEnabled=true;h.imageSmoothingQuality='high';h.drawImage(tex.image,0,0,w,z);
    levels.push({w,h:z,px:h.getImageData(0,0,w,z).data});
   }
   const item={levels,flip:tex.flipY,clamp:tex.wrapS===T.ClampToEdgeWrapping};
   maps.set(tex,item);return item;
  }catch{return null;}
 }
 function pack(g){
   const src=g.attributes.position; const idx=g.index; const max=idx?.count??src.count;
   const stride=1; // Never skip triangles: doing so perforates curved meshes.
   const tris=[];
   for(let j=0;j+2<max;j+=3*stride){
    const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;
    const ax=src.getX(b)-src.getX(a),ay=src.getY(b)-src.getY(a),az=src.getZ(b)-src.getZ(a);
    const bx=src.getX(c)-src.getX(a),by=src.getY(c)-src.getY(a),bz=src.getZ(c)-src.getZ(a);
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,q=Math.hypot(x,y,z)||1;
    tris.push([a,b,c,x/q,y/q,z/q]);
   }
   const o={src,tris,pos:new Float32Array(src.count*4)};cache.set(g,o);return o;
 }
 return {domElement,isSoftware:true,shadowMap:{},setPixelRatio(){},
 setSize(w,h){if(!w||!h)return;const s=Math.min(1,680/w,520/h);w=Math.max(1,Math.round(w*s));h=Math.max(1,Math.round(h*s));
   if(domElement.width===w&&domElement.height===h&&image)return;domElement.width=w;domElement.height=h;image=ctx.createImageData(w,h);depth=new Float32Array(w*h);},
 render(scene,camera){
  if(!image)return;
  scene.updateMatrixWorld();camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const W=domElement.width,H=domElement.height, color=image.data;depth.fill(2);
  for(let i=0;i<color.length;i+=4){color[i]=59;color[i+1]=61;color[i+2]=58;color[i+3]=255;}
  const glass=[];
  function mesh(o,glassPass=false){
   if(!o.layers.test(camera.layers)||!o.isMesh||!o.material||!o.geometry.attributes.position||o.geometry.parameters?.width===125)return;
   const {src,tris,pos}=cache.get(o.geometry)??pack(o.geometry);
   const mat=Array.isArray(o.material)?o.material[0]:o.material;const uv=o.geometry.attributes.uv;
   if(mat.userData?.softwareGlass&&!glassPass){glass.push(o);return;}
   if(mat.transparent&&!glassPass&&mat.opacity<.26)return;const bc=mat.color??new T.Color('#d7c7ad');
   const mirror=o.matrixWorld.determinant()<0;const map=uv&&pixels(mat.map,mat.userData?.fullAtlas);
   mv.multiplyMatrices(vp,o.matrixWorld);nc.getNormalMatrix(o.matrixWorld);
   let smooth=null;
   const normals=o.geometry.attributes.normal;
   if(mat.userData?.smoothPreview&&normals&&!map&&!glassPass){
    smooth=new Float32Array(src.count);
    for(let i=0;i<src.count;i++){
      n.set(normals.getX(i),normals.getY(i),normals.getZ(i)).applyMatrix3(nc).normalize();
      if(mat.userData?.basinDepth){
        v.set(src.getX(i),src.getY(i),src.getZ(i),1).applyMatrix4(o.matrixWorld);
        const d=Math.min(1,Math.max(0,(mat.userData.basinTop-v.y)/mat.userData.basinDepth));
        const key=Math.max(0,n.dot(new T.Vector3(-.72,.60,.36).normalize()));
        smooth[i]=Math.pow(Math.min(1.05,(.59+.47*key)*(1-.43*d)),.4545);
      }else smooth[i]=Math.pow(.55+.47*Math.max(0,n.dot(illum)),.4545);
    }
   }
   for(let a=0,i=0;a<src.count;a++,i+=4){v.set(src.getX(a),src.getY(a),src.getZ(a),1).applyMatrix4(mv);pos[i+3]=v.w;const q=1/v.w;pos[i]=(1+v.x*q)*W*.5;pos[i+1]=(1-v.y*q)*H*.5;pos[i+2]=v.z*q;}
   function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,red,green,blue,uvs=null,shade=null){
    const tint=mat.userData.lightTint;
    if(tint){red*=Math.sqrt(tint.x);green*=Math.sqrt(tint.y);blue*=Math.sqrt(tint.z);}
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,k=ux*vy-uy*vx;
    if((mirror?k:-k)<.09&&mat.side!==T.DoubleSide)return;
    if(Math.abs(k)<.09)return;
    const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
    const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
    if(x1<x0||y1<y0)return;
    let sample;
    if(uvs){
      const base=map.levels[0],du=uvs[1]-uvs[0],ut=uvs[2]-uvs[0],dv=uvs[4]-uvs[3],vt=uvs[5]-uvs[3];
      const footprint=Math.max(Math.hypot((du*vy-ut*uy)*base.w,(dv*vy-vt*uy)*base.h),Math.hypot((-du*vx+ut*ux)*base.w,(-dv*vx+vt*ux)*base.h))/Math.abs(k);
      sample=map.levels[Math.max(0,Math.min(map.levels.length-1,Math.round(Math.log2(Math.max(1,footprint)))))];
    }
    const zb=bz-az,zc=cz-az;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const xx=x+.5-ax,yy=y+.5-ay,q=(xx*vy-yy*vx)/k,t=(ux*yy-uy*xx)/k;if(q<0||t<0||q+t>1)continue;
     const z=az+q*zb+t*zc,i=y*W+x;if(z>=depth[i])continue;
     const j=i*4;
     if(glassPass){
      const alpha=mat.opacity*.82,beta=1-alpha;
      color[j]=color[j]*beta+red*alpha;color[j+1]=color[j+1]*beta+green*alpha;color[j+2]=color[j+2]*beta+blue*alpha;
      continue;
     }
     depth[i]=z;
     if(uvs){
      const q0=(1-q-t)*uvs[6],q1=q*uvs[7],q2=t*uvs[8],div=q0+q1+q2;
      const U=(q0*uvs[0]+q1*uvs[1]+q2*uvs[2])/div,V=(q0*uvs[3]+q1*uvs[4]+q2*uvs[5])/div,
        u=map.clamp?Math.max(0,Math.min(.9999,U)):U-Math.floor(U),
        w=map.clamp?Math.max(0,Math.min(.9999,V)):V-Math.floor(V),
        su=Math.max(0,Math.min(sample.w-1.001,u*sample.w-.5)),
        sv=Math.max(0,Math.min(sample.h-1.001,(map.flip?1-w:w)*sample.h-.5));
      const ix=su|0,iy=sv|0,fx=su-ix,fy=sv-iy,ms=(iy*sample.w+ix)*4,mt=ms+sample.w*4;
      const pix=sample.px,w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
      color[j]=red*(pix[ms]*w0+pix[ms+4]*w1+pix[mt]*w2+pix[mt+4]*w3)/255;
      color[j+1]=green*(pix[ms+1]*w0+pix[ms+5]*w1+pix[mt+1]*w2+pix[mt+5]*w3)/255;
      color[j+2]=blue*(pix[ms+2]*w0+pix[ms+6]*w1+pix[mt+2]*w2+pix[mt+6]*w3)/255;
     }else{const h=shade?shade[0]*(1-q-t)+shade[1]*q+shade[2]*t:1;color[j]=red*h;color[j+1]=green*h;color[j+2]=blue*h;}
    }
   }
   for(const [a0,b0,c0,nx,ny,nz] of tris){
    const a=a0*4,b=b0*4,c=c0*4;
    const near=.048,wa=pos[a+3],wb=pos[b+3],wc=pos[c+3];
    if(Math.max(wa,wb,wc)<near)continue;
    n.set(nx,ny,nz).applyMatrix3(nc).normalize();const l=mat.isMeshBasicMaterial||smooth?1:.55+.47*Math.max(0,n.dot(illum));
    const red=Math.min(255,255*Math.pow(bc.r*l,.4545)),green=Math.min(255,255*Math.pow(bc.g*l,.4545)),blue=Math.min(255,255*Math.pow(bc.b*l,.4545));
    if(Math.min(wa,wb,wc)>=near){
       let uvParams=null;
       if(map){const u=uv.getX(a0),v=uv.getY(a0);uvParams=[u,uv.getX(b0),uv.getX(c0),v,uv.getY(b0),uv.getY(c0),1/wa,1/wb,1/wc];}
       triangle(pos[a],pos[a+1],pos[a+2],pos[b],pos[b+1],pos[b+2],pos[c],pos[c+1],pos[c+2],red,green,blue,uvParams,smooth?[smooth[a0],smooth[b0],smooth[c0]]:null);continue;
    }
    const idx=[a,b,c], ids=[a0,b0,c0], poly=[];
    for(let j=0;j<3;j++){
      const i=idx[j],k=idx[(j+1)%3],w=pos[i+3],u=pos[k+3];
      const uv0=map?[uv.getX(ids[j]),uv.getY(ids[j])]:[0,0];
      if(w>=near)poly.push([pos[i],pos[i+1],pos[i+2],uv0[0],uv0[1],1/w,smooth?smooth[ids[j]]:1]);
      if((w>=near)!==(u>=near)){
        const t=(near-w)/(u-w);
        const point=[0,1,2].map(n=>(pos[i+n]*w*(1-t)+pos[k+n]*u*t)/near);
        const uv1=map?[uv.getX(ids[(j+1)%3]),uv.getY(ids[(j+1)%3])]:[0,0];
        poly.push([...point,uv0[0]+(uv1[0]-uv0[0])*t,uv0[1]+(uv1[1]-uv0[1])*t,1/near,smooth?T.MathUtils.lerp(smooth[ids[j]],smooth[ids[(j+1)%3]],t):1]);
      }
    }
    for(let i=1;i+1<poly.length;i++){
      const a=poly[0],b=poly[i],c=poly[i+1];
      triangle(...a.slice(0,3),...b.slice(0,3),...c.slice(0,3),red,green,blue,
        map?[a[3],b[3],c[3],a[4],b[4],c[4],a[5],b[5],c[5]]:null,smooth?[a[6],b[6],c[6]]:null);
    }
   }
  }
  scene.traverseVisible(o=>mesh(o));
  for(const o of glass)mesh(o,true);
  ctx.putImageData(image,0,0);
 }};
}
