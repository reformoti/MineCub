'use strict';
// Об’ємна геометрія, текстура шкірки та студійне освітлення.
((scope)=>{
  const G=scope.AppleProgression||(typeof require==='function'?require('./progression.js'):null);
  const Orbit=scope.AppleOrbit||(typeof require==='function'?require('./rotation-controls.js'):null);
  const Leaf=scope.AppleLeaf||(typeof require==='function'?require('./leaf-model.js'):null);
  const Visual=scope.AppleVisualSettings||(typeof require==='function'?require('./visual-settings.js'):null);
  const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const skin={image:null,pixels:null,width:0,height:0,version:0};
  if(typeof scope.Image==='function'&&scope.document){const image=new scope.Image();image.onload=()=>{skin.image=image;skin.version++;try{const c=scope.document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);skin.pixels=ctx.getImageData(0,0,c.width,c.height).data;skin.width=c.width;skin.height=c.height}catch{}};image.src='assets/apple-skin.webp'}
  function svg(p,index=0){
    const form=G.appleForm(p),points=[];
    for(let i=0;i<G.sides(p);i++){
      const a=-Math.PI/4+i*TAU/G.sides(p),cs=Math.cos(a),sn=Math.sin(a);
      const x=100+cs*76*(1-form*sn*.14);
      const y=100+sn*76+form*(sn<0?24*Math.exp(-((cs/.3)**2))-8*(1-Math.exp(-((cs/.3)**2))):-10*Math.exp(-((cs/.26)**2)));
      points.push(x.toFixed(2)+','+y.toFixed(2));
    }
    const stemY=24+24*form;
    return `<svg viewBox="0 0 200 210" aria-hidden="true"><defs><linearGradient id="fruit-${index}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d02a36"/><stop offset="1" stop-color="#8a111b"/></linearGradient></defs><polygon points="${points.join(' ')}" fill="url(#fruit-${index})"/>${G.hasStem(p)?`<path class="fruit-stem" d="M100 ${stemY+2} Q99 ${stemY-13} 109 ${stemY-22}" fill="none" stroke="#856044" stroke-width="5" stroke-linecap="round"/>${form?`${Leaf.svg(index,stemY,form)}`:''}`:''}</svg>`;
  }
  function normal(v){const length=Math.hypot(...v)||1;return v.map(x=>x/length)}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  const minus=(a,b)=>a.map((x,i)=>x-b[i]);
  function surface(v,u,depth){
    const sn=Math.sin(v),r=sn*(.92+.13*Math.cos(v))*(1+.035*Math.cos(u*5)*sn);
    return[r*Math.cos(u)*(1+.022*Math.sin(u*3+v)),Math.cos(v)-.26*Math.exp(-v*v*10)+.075*Math.exp(-((Math.PI-v)**2)*12)+.012*Math.sin(u*3)*sn*sn,r*Math.sin(u)*depth];
  }
  function surfaceNormal(v,u,depth){
    const e=.001,du=minus(surface(v,u+e,depth),surface(v,u-e,depth));
    const dv=minus(surface(Math.min(Math.PI-.00001,v+e),u,depth),surface(Math.max(.00001,v-e),u,depth));
    return normal(cross(du,dv));
  }
  function createGeometry(level,low=false,cinematic=false,waterLevel=0,combat=false){
    level=clamp(Math.round(level),1,10);const depth=level/10;
    const latitude=combat?18:cinematic?(low?20+level*3:24+level*6):low?16+level*2:16+level*4,longitude=combat?28:cinematic?(low?32+level*5:48+level*10):low?28+level*3:32+level*5,data=[];
    const vertex=(position,n,kind)=>data.push(...position,...n,kind);
    const quad=(p,n,kind)=>{for(const i of[0,1,2,0,2,3])vertex(p[i],n[i],kind)};
    for(let j=0;j<latitude;j++)for(let i=0;i<longitude;i++){
      const params=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]].map(([a,b])=>[.0001+a*(Math.PI-.0002)/latitude,b*TAU/longitude]);
      quad(params.map(([v,u])=>surface(v,u,depth)),params.map(([v,u])=>surfaceNormal(v,u,depth)),0);
    }
    const stemPoint=(t,u)=>[.025+t*.13+.036*Math.cos(u),.75+t*.4,.036*Math.sin(u)*depth];
    for(let j=0;j<8;j++)for(let i=0;i<12;i++){
      const params=[[j,i],[j+1,i],[j+1,i+1],[j,i+1]].map(([a,b])=>[a/8,b*TAU/12]);
      quad(params.map(([t,u])=>stemPoint(t,u)),params.map(([,u])=>normal([Math.cos(u),-.13,Math.sin(u)/depth])),1);
    }
    const leafRows=combat?24:low?40:64,leafColumns=combat?4:low?6:8;
    for(let j=0;j<leafRows;j++)for(let i=0;i<leafColumns;i++){
      const uv=[[j,i],[j+1,i],[j+1,i+1],[j,i+1]].map(([a,b])=>[a/leafRows,-1+b*2/leafColumns]);
      quad(uv.map(([t,w])=>Leaf.point(t,w,depth)),uv.map(([t,w])=>Leaf.normal(t,w,depth)),2);
    }
    // Підняті над шкіркою об’ємні краплі; геометрія рухається разом із плодом.
    const drops=[0,12,22,34][clamp(Math.round(waterLevel),0,3)],rings=combat?4:low?6:8,segments=combat?6:low?10:14;
    for(let d=0;d<drops;d++){
      const v=.23+Math.acos(1-2*(d+.5)/drops)*.85,u=d*2.39996323,point=surface(v,u,depth),out=surfaceNormal(v,u,depth),radius=.027+(d%5)*.006,center=point.map((x,i)=>x+out[i]*radius*.11);
      const bead=(a,b)=>[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
      for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const normals=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]].map(([a,b])=>bead(.0001+a*(Math.PI-.0002)/rings,b*TAU/segments));quad(normals.map(n=>center.map((x,k)=>x+(n[k]-.6*out[k]*(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]))*radius)),normals.map(n=>normal(n.map((x,k)=>x+1.5*out[k]*(n[0]*out[0]+n[1]*out[1]+n[2]*out[2])))),4)}
    }
    return new Float32Array(data);
  }
  function matrixMultiply(a,b){const out=[];for(let col=0;col<3;col++)for(let row=0;row<3;row++)out[col*3+row]=a[row]*b[col*3]+a[3+row]*b[col*3+1]+a[6+row]*b[col*3+2];return out}
  function rotation(direction,angle){
    let axis=[0,0,1];if(direction==='clockwise')angle=-angle;
    if(direction==='horizontal')axis=[0,1,0];else if(direction==='vertical')axis=[1,0,0];else if(direction==='diagonal')axis=normal([1,1,0]);
    const[x,y,z]=axis,c=Math.cos(angle),s=Math.sin(angle),t=1-c;
    const r=[c+x*x*t,y*x*t+z*s,z*x*t-y*s,x*y*t-z*s,c+y*y*t,z*y*t+x*s,x*z*t+y*s,y*z*t-x*s,c+z*z*t];
    const a=-.15,ct=Math.cos(a),st=Math.sin(a);return matrixMultiply([1,0,0,0,ct,st,0,-st,ct],r);
  }
  function modelRotation(p,angle,index=0){return p.direction==='free'?matrixMultiply(Orbit.matrix(p.freeRotation),rotation('clockwise',0)):rotation(p.direction,angle+index*.23)}
  function transform(m,p){return[m[0]*p[0]+m[3]*p[1]+m[6]*p[2],m[1]*p[0]+m[4]*p[1]+m[7]*p[2],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]]}
  function layout(width,height,count,orbit){
    if(Number.isFinite(orbit))return Array.from({length:count},(_,i)=>{const a=i*TAU/count+orbit;return{x:width/2+Math.cos(a)*Math.min(width*.38,600),y:height*.5+Math.sin(a)*height*.31,scale:Math.min(width*.055,height*.075,70)}});
    const columns=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/columns),cell=Math.min(count===1?280:140,width/(columns+.4),height/(rows+.2));
    return Array.from({length:count},(_,i)=>{const row=Math.floor(i/columns),n=Math.min(columns,count-row*columns);return{x:width/2+(i%columns-(n-1)/2)*cell,y:height/2+(row-(rows-1)/2)*cell+cell*.04,scale:cell*.38}});
  }
  function shakeOffset(p,now,index=0,paused=false){const level=Math.max(0,Math.min(24,p.shakeLevel||0));if(!level||paused||p.reduceMotion||Visual?.enabled('shake')===false)return{x:0,y:0};const amplitude=.6+level*.17,t=now/1000;return{x:(Math.sin(t*43+index*2)+Math.sin(t*67+index))*.5*amplitude,y:Math.sin(t*53+index*3)*amplitude}}
  function layoutFor(p,width,height,now=0){const objects=layout(width,height,p.appleCount,p.badOrbitAngle);return objects.map((o,i)=>{const point=p.layoutUnlocked&&!Number.isFinite(p.badOrbitAngle)?p.applePositions?.[i]:null,shake=shakeOffset(p,now,i,p.arranging);if(point){o.x=clamp(point.x*width,o.scale*1.25,width-o.scale*1.25);o.y=clamp(point.y*height,o.scale*1.4,height-o.scale*1.4)}return{...o,x:o.x+shake.x,y:o.y+shake.y}})}
  function bodyColor(p,now,index){if(!p.rainbow)return[.75,.035,.055];if(p.renderColors===false||Visual?.enabled('colors')===false)now=0;const period=p.cinematic?6000:10000,h=((now/period+index/Math.max(1,p.appleCount))%1+1)%1,k=n=>(n+h*6)%6;return[5,3,1].map(n=>.92*(1-.94*Math.max(0,Math.min(k(n),4-k(n),1))))}
  // Фіксована студійна схема: тепле верхнє світло, холодне заповнення та контровий обідок.
  const KEY_LIGHT=normal([-.6,.85,1.3]),FILL_LIGHT=normal([.9,.1,.35]),RIM_LIGHT=normal([-.35,.5,-1]);
  const SHADOW_COLOR=[.005,.004,.009],BOUNCE_COLOR=[.18,.19,.24];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function shadeSurface(n,position,kind,body,polish,lightLevel=0){
    const base=kind<.5?body:kind<1.5?[.29,.16,.075]:Leaf.BASE;if(lightLevel<0)return kind>3.5?body.map(v=>clamp(v*.4+.25)):base;
    const view=normal([-position[0]*.12,-position[1]*.12,4.5-position[2]]),half=normal(KEY_LIGHT.map((v,i)=>v+view[i]));
    const key=Math.max(0,dot(n,KEY_LIGHT)),fill=Math.max(0,dot(n,FILL_LIGHT)),back=Math.max(0,dot(n,RIM_LIGHT));
    const fresnel=Math.pow(1-Math.max(0,dot(n,view)),3),spec=Math.max(0,dot(n,half));
    const broad=Math.pow(spec,18),gloss=Math.pow(spec,35+polish*85),ambient=.12+.12*(n[1]*.5+.5);
    if(kind>1.5&&kind<2.5)return base.map((v,i)=>clamp(v*(.26+key*.68+fill*.15)+[.12,.18,.07][i]*back*.12+gloss*.045+fresnel*.025));
    if(kind>3.5)return body.map((v,i)=>clamp(v*(.28+key*.3)+[.025,.04,.055][i]+fresnel*.5+Math.pow(spec,76)*1.4+broad*.08));
    const detail=clamp(lightLevel,0,3)/3;
    const freckle=Math.pow(Math.max(0,Math.sin(position[0]*91)*Math.sin(position[1]*83)*Math.sin(position[2]*71)),12)*.022*polish;
    return base.map((v,i)=>clamp(v*(ambient+key*(.83+detail*.15)+fill*(.16+detail*.06))+[.46,.64,1][i]*(back*(.08+detail*.08)+fresnel*(.07+detail*.05))+(kind<.5?[1,.91,.82][i]*(broad*.17+gloss*(.22+.6*polish+detail*.25))+freckle:gloss*.1)));
  }
  function shadowFootprint(o,level=0){return{x:o.x+o.scale*.22,y:o.y+o.scale*1.08,rx:o.scale*(1.14+level*.04),ry:o.scale*(.3+level*.015)}}
  function shadowOpacity(x,y,level=0){const radius=Math.hypot(x,y);return radius>=1?0:Math.min(.9,.62+level*.06)*Math.exp(-(x*x+y*y)*3.5)*(1-clamp((radius-.75)/.25))}
  const vertexSource=`
    attribute vec3 a_position;
    attribute vec3 a_normal;
    attribute float a_kind;
    uniform mat3 u_rotation;
    uniform vec2 u_scale;
    uniform vec2 u_offset;
    varying vec3 v_position;
    varying vec3 v_surface;
    varying vec3 v_normal;
    varying float v_kind;
    void main(){
      if(a_kind>2.5&&a_kind<3.5){v_position=a_position;v_surface=a_position;v_normal=vec3(0.,0.,1.);v_kind=a_kind;gl_Position=vec4(u_offset+a_position.xy*u_scale,.9,1.);return;}
      vec3 p=u_rotation*a_position;
      v_position=p;v_surface=a_position;v_normal=u_rotation*a_normal;v_kind=a_kind;
      float perspective=4.5/(4.5-p.z);
      gl_Position=vec4(u_offset+p.xy*u_scale*perspective,-p.z*.25,1.0);
    }`;
  const fragmentSource=`
    precision mediump float;
    uniform vec3 u_body;
    uniform float u_polish;
    uniform float u_light;
    uniform float u_shadow;
    uniform sampler2D u_skin;
    uniform float u_skinReady;
    uniform float u_depth;
    uniform float u_rainbow;
    varying vec3 v_position;
    varying vec3 v_surface;
    varying vec3 v_normal;
    varying float v_kind;
    ${Leaf.glsl}
    void main(){
      if(v_kind>2.5&&v_kind<3.5){vec2 uv=v_position.xy*vec2(1.7,2.1);float radius=length(uv);float shadow=min(.9,.62+u_shadow*.06)*exp(-dot(uv,uv)*3.5)*(1.-clamp((radius-.75)/.25,0.,1.));float halo=(.48+u_shadow*.045)*exp(-dot(v_position.xy,v_position.xy)*3.)*(1.-smoothstep(.7,1.,length(v_position.xy)));float a=shadow+halo*(1.-shadow);vec3 color=(vec3(.005,.004,.009)*shadow+vec3(.18,.19,.24)*halo*(1.-shadow))/max(a,.0001);gl_FragColor=vec4(color,a);return;}
      if(u_light<0.){vec3 flatColor=v_kind<.5?u_body:v_kind<1.5?vec3(.29,.16,.075):leafMaterial(leafUV(v_surface));if(v_kind<.5&&u_skinReady>.5){vec2 uv=vec2(atan(v_surface.z/max(.1,u_depth),v_surface.x)/6.2831853+.5,acos(clamp(v_surface.y,-1.,1.))/3.14159265);vec3 photo=texture2D(u_skin,uv).rgb;flatColor=mix(photo,u_body*(.32+.8*max(photo.r,max(photo.g,photo.b))),u_rainbow);}if(v_kind>3.5)flatColor=u_body*.4+vec3(.25);gl_FragColor=vec4(flatColor,1.);return;}
      vec3 n=normalize(v_normal);if(!gl_FrontFacing)n=-n;
      vec3 light=normalize(vec3(-.6,.85,1.3)),fill=normalize(vec3(.9,.1,.35)),back=normalize(vec3(-.35,.5,-1.));
      vec3 view=normalize(vec3(-v_position.xy*.12,4.5-v_position.z));
      float key=max(0.,dot(n,light)),fillAmount=max(0.,dot(n,fill)),backAmount=max(0.,dot(n,back));
      float spec=max(0.,dot(n,normalize(light+view))),broad=pow(spec,18.),gloss=pow(spec,35.+u_polish*85.);
      float fresnel=pow(1.-max(0.,dot(n,view)),3.);
      if(v_kind>1.5&&v_kind<2.5){vec3 blade=leafMaterial(leafUV(v_surface));vec3 leafLight=blade*(.26+key*.68+fillAmount*.15)+vec3(.12,.18,.07)*backAmount*.12+gloss*.045+fresnel*.025;gl_FragColor=vec4(clamp(leafLight,0.,1.),1.);return;}
      vec3 base=v_kind<.5?u_body:vec3(.29,.16,.075);
      if(v_kind<.5&&u_skinReady>.5){vec2 uv=vec2(atan(v_surface.z/max(.1,u_depth),v_surface.x)/6.2831853+.5,acos(clamp(v_surface.y,-1.,1.))/3.14159265);vec3 photo=texture2D(u_skin,uv).rgb;base=mix(photo,u_body*(.32+.8*max(photo.r,max(photo.g,photo.b))),u_rainbow);}
      if(v_kind>3.5){gl_FragColor=vec4(clamp(u_body*(.28+key*.3)+vec3(.025,.04,.055)+fresnel*.5+pow(spec,76.)*1.4+broad*.08,0.,1.),1.);return;}
      float detail=u_light/3.;
      float freckle=pow(max(0.,sin(v_position.x*91.)*sin(v_position.y*83.)*sin(v_position.z*71.)),12.)*.022*u_polish;
      vec3 color=base*(.12+.12*(n.y*.5+.5)+key*(.83+detail*.15)+fillAmount*(.16+detail*.06))+vec3(.46,.64,1.)*(backAmount*(.08+detail*.08)+fresnel*(.07+detail*.05));
      if(v_kind<.5)color+=vec3(1.,.91,.82)*(broad*.17+gloss*(.22+.6*u_polish+detail*.25))+freckle;
      else color+=gloss*.1;
      gl_FragColor=vec4(color,1.0);
    }`;
  function webglRenderer(canvas,gl){
    let program,buffer,shadowBuffer,attributes,skinTexture,skinVersion=-1,uniforms,level=-1,wetLevel=-1,lost=false,disposed=false;
    function init(){
      function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
      const vs=shader(gl.VERTEX_SHADER,vertexSource),fs=shader(gl.FRAGMENT_SHADER,fragmentSource);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      attributes=[['a_position',3,0],['a_normal',3,12],['a_kind',1,24]].map(([name,size,offset])=>[gl.getAttribLocation(program,name),size,offset]);bind(buffer);
      shadowBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,shadowBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,0,0,1,3,1,-1,0,0,0,1,3,1,1,0,0,0,1,3,-1,-1,0,0,0,1,3,1,1,0,0,0,1,3,-1,1,0,0,0,1,3]),gl.STATIC_DRAW);bind(buffer);
      uniforms=Object.fromEntries(['rotation','scale','offset','body','polish','light','shadow','skin','skinReady','depth','rainbow'].map(name=>[name,gl.getUniformLocation(program,'u_'+name)]));
      skinTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skinTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([190,12,20,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);skinVersion=-1;
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);level=-1;lost=false;
    }
    function bind(target){gl.bindBuffer(gl.ARRAY_BUFFER,target);for(const[at,size,offset]of attributes){gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,28,offset)}}
    let vertexCount=0;init();canvas.dataset.renderer='webgl';
    const onLost=e=>{e.preventDefault();lost=true},onRestored=()=>{if(!disposed)init()};
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
    return{draw(p,angle,now){
      p=Visual?.apply(p)||p;
      if(disposed||lost)return;const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
      const dpr=p.badOrbitAngle==null?Math.min(Math.max(scope.devicePixelRatio||1,1.5),2):Math.min(1,1280/b.width,720/b.height),w=Math.round(b.width*dpr),h=Math.round(b.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
      const current=Math.round(G.appleVolume(p)*10);if(current!==level||wetLevel!==(p.waterLevel||0)){const data=createGeometry(current,p.badOrbitAngle!=null,p.cinematic,p.waterLevel||0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);vertexCount=data.length/7;level=current;wetLevel=p.waterLevel||0}
      const objects=layoutFor(p,b.width,b.height,now);
      // М’які проєктовані тіні малюються до моделей, щоб не закривати плоди.
      gl.uniform1f(uniforms.shadow,p.shadowLevel||0);gl.uniform1f(uniforms.light,p.renderLighting===false?-1:p.lightLevel||0);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);bind(shadowBuffer);
      if(p.renderShadows!==false)for(const o of objects){const shadow=shadowFootprint(o,p.shadowLevel||0);gl.uniform2f(uniforms.scale,shadow.rx*1.7*2/b.width,shadow.ry*2.1*2/b.height);gl.uniform2f(uniforms.offset,shadow.x*2/b.width-1,1-shadow.y*2/b.height);gl.drawArrays(gl.TRIANGLES,0,6)}
      gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);bind(buffer);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skinTexture);if(skin.image&&skinVersion!==skin.version){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,skin.image);skinVersion=skin.version}gl.uniform1i(uniforms.skin,0);gl.uniform1f(uniforms.skinReady,skinVersion>=0&&G.appleVolume(p)===1?1:0);gl.uniform1f(uniforms.depth,G.appleVolume(p));gl.uniform1f(uniforms.rainbow,p.rainbow?1:0);
      gl.uniform1f(uniforms.polish,G.appleVolume(p));
      objects.forEach((o,i)=>{
        gl.uniformMatrix3fv(uniforms.rotation,false,new Float32Array(modelRotation(p,angle,i)));
        gl.uniform2f(uniforms.scale,o.scale*2/b.width,o.scale*2/b.height);gl.uniform2f(uniforms.offset,o.x*2/b.width-1,1-o.y*2/b.height);
        gl.uniform3fv(uniforms.body,new Float32Array(bodyColor(p,now,i)));gl.drawArrays(gl.TRIANGLES,0,vertexCount);
      });
    },dispose(){disposed=true;canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);gl.deleteBuffer(buffer);gl.deleteBuffer(shadowBuffer);gl.deleteTexture(skinTexture);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}};
  }
  function canvasRenderer(canvas){
    const c=canvas.getContext('2d');canvas.dataset.renderer='canvas';
    let level=-1,wetLevel=-1,vertices,indices,projected,image,depthBuffer,last=-Infinity,disposed=false;
    function prepare(current,cinematic,water,combat){
      const data=createGeometry(current,true,cinematic,combat?Math.min(water,1):water,combat),unique=[],lookup=new Map(),triangles=[];
      for(let i=0;i<data.length;i+=7){const vertex=data.slice(i,i+7),key=vertex.join(',');let index=lookup.get(key);if(index===undefined){index=unique.length/7;lookup.set(key,index);unique.push(...vertex)}triangles.push(index)}
      vertices=new Float32Array(unique);indices=new Uint32Array(triangles);projected=new Float32Array(unique.length/7*10);level=current;wetLevel=water;
    }
    return{draw(p,angle,now){
      p=Visual?.apply(p)||p;
      if(disposed||!c||now-last<1000/(p.combat?15:p.appleCount>3?24:40))return;last=now;
      const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
      const dpr=p.badOrbitAngle!=null?Math.min(1,720/b.width,405/b.height):p.combat?1:Math.min(Math.max(scope.devicePixelRatio||1,p.cinematic||p.appleCount===1?1.5:1.25),2),w=Math.round(b.width*dpr),h=Math.round(b.height*dpr);
      if(canvas.width!==w||canvas.height!==h||!image){canvas.width=w;canvas.height=h;image=c.createImageData(w,h);depthBuffer=new Float32Array(w*h)}
      image.data.fill(0);depthBuffer.fill(-Infinity);const pixels=image.data,current=Math.round(G.appleVolume(p)*10);if(level!==current||wetLevel!==(p.waterLevel||0))prepare(current,p.cinematic,p.waterLevel||0,p.combat);
      const objects=layoutFor(p,b.width,b.height,now);
      if(p.renderShadows!==false)for(const o of objects){const sh=shadowFootprint(o,p.shadowLevel||0),sx=sh.x*dpr,sy=sh.y*dpr,rx=sh.rx*dpr*1.7,ry=sh.ry*dpr*2.1;
        for(let y=Math.max(0,Math.floor(sy-ry));y<=Math.min(h-1,Math.ceil(sy+ry));y++)for(let x=Math.max(0,Math.floor(sx-rx));x<=Math.min(w-1,Math.ceil(sx+rx));x++){const nx=(x+.5-sx)/rx,ny=(y+.5-sy)/ry,edge=clamp((Math.hypot(nx,ny)-.7)/.3),halo=(.48+(p.shadowLevel||0)*.045)*Math.exp(-(nx*nx+ny*ny)*3)*(1-edge*edge*(3-2*edge)),shadow=shadowOpacity(nx*1.7,ny*2.1,p.shadowLevel||0),alpha=shadow+halo*(1-shadow),pixel=(y*w+x)*4;if(alpha>0){const old=pixels[pixel+3]/255,total=alpha+old*(1-alpha);for(let channel=0;channel<3;channel++){const color=SHADOW_COLOR[channel]*shadow+BOUNCE_COLOR[channel]*halo*(1-shadow);pixels[pixel+channel]=(color+pixels[pixel+channel]/255*old*(1-alpha))/total*255}pixels[pixel+3]=total*255}}

      }
      objects.forEach((o,index)=>{
        const r=modelRotation(p,angle,index),body=bodyColor(p,now,index);
        for(let i=0,k=0;i<vertices.length;i+=7,k+=10){
          const v=transform(r,[vertices[i],vertices[i+1],vertices[i+2]]);let n=transform(r,[vertices[i+3],vertices[i+4],vertices[i+5]]);const kind=vertices[i+6];
          if(kind>=1.5&&n[2]<0)n=n.map(x=>-x);
          const color=shadeSurface(n,v,kind,body,level/10,p.renderLighting===false?-1:p.lightLevel||0);
          const perspective=4.5/(4.5-v[2]);projected[k]=(o.x+v[0]*o.scale*perspective)*dpr;projected[k+1]=(o.y-v[1]*o.scale*perspective)*dpr;projected[k+2]=v[2];
          for(let channel=0;channel<3;channel++)projected[k+3+channel]=color[channel]*255;
          projected[k+6]=n[2];projected[k+7]=kind;const leafUV=kind>1.5&&kind<2.5?Leaf.uv([vertices[i],vertices[i+1],vertices[i+2]]):null;projected[k+8]=leafUV?leafUV[0]:Math.atan2(vertices[i+2]/Math.max(.1,level/10),vertices[i])/TAU+.5;projected[k+9]=leafUV?leafUV[1]:Math.acos(clamp(vertices[i+1],-1,1))/Math.PI;
        }
        for(let at=0;at<indices.length;at+=3){
          const a=indices[at]*10,b=indices[at+1]*10,d=indices[at+2]*10;
          if(projected[a+7]<1.5&&projected[a+6]+projected[b+6]+projected[d+6]<0)continue;
          const ax=projected[a],ay=projected[a+1],bx=projected[b],by=projected[b+1],cx=projected[d],cy=projected[d+1];
          const denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(denominator)<.00001)continue;
          const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
          const sx=(by-cy)/denominator,sy=(cx-bx)/denominator,tx=(cy-ay)/denominator,ty=(ax-cx)/denominator;
          let au=projected[a+8],bu=projected[b+8],cu=projected[d+8];if(Math.max(au,bu,cu)-Math.min(au,bu,cu)>.5){if(au<.5)au++;if(bu<.5)bu++;if(cu<.5)cu++}
          const av=projected[a+9],bv=projected[b+9],cv=projected[d+9],bodyMin=Math.min(...body),bodyMax=Math.max(...body);
          for(let y=top;y<=bottom;y++){
            let u=sx*(left+.5-cx)+sy*(y+.5-cy),v=tx*(left+.5-cx)+ty*(y+.5-cy);
            for(let x=left;x<=right;x++,u+=sx,v+=tx){const q=1-u-v;if(u<-.00001||v<-.00001||q<-.00001)continue;const position=y*w+x,z=u*projected[a+2]+v*projected[b+2]+q*projected[d+2];if(z<depthBuffer[position])continue;depthBuffer[position]=z;const pixel=position*4;for(let channel=0;channel<3;channel++)pixels[pixel+channel]=u*projected[a+3+channel]+v*projected[b+3+channel]+q*projected[d+3+channel];if(projected[a+7]<.5&&level===10&&skin.pixels){const texU=((u*au+v*bu+q*cu)%1+1)%1,texV=clamp(u*av+v*bv+q*cv),at=(Math.min(skin.height-1,Math.floor(texV*skin.height))*skin.width+Math.min(skin.width-1,Math.floor(texU*skin.width)))*4,tr=skin.pixels[at]/255,tg=skin.pixels[at+1]/255,tb=skin.pixels[at+2]/255,photoMax=Math.max(tr,tg,tb),red=pixels[pixel]/255,green=pixels[pixel+1]/255,blue=pixels[pixel+2]/255,spec=p.renderLighting===false?0:Math.max(0,Math.min(red,green,blue)-bodyMin*.8),diffuse=p.renderLighting===false?1:Math.max(.1,(Math.max(red,green,blue)-spec)/bodyMax);pixels[pixel]=clamp((p.rainbow?body[0]*(.32+.8*photoMax):tr)*diffuse+spec)*255;pixels[pixel+1]=clamp((p.rainbow?body[1]*(.32+.8*photoMax):tg)*diffuse+spec)*255;pixels[pixel+2]=clamp((p.rainbow?body[2]*(.32+.8*photoMax):tb)*diffuse+spec)*255}if(projected[a+7]>1.5&&projected[a+7]<2.5){const leafColor=Leaf.material(u*au+v*bu+q*cu,u*av+v*bv+q*cv);for(let channel=0;channel<3;channel++)pixels[pixel+channel]=clamp(pixels[pixel+channel]/255*leafColor[channel]/Leaf.BASE[channel])*255}pixels[pixel+3]=255}
          }
        }
      });c.putImageData(image,0,0);
    },dispose(){disposed=true;vertices=null;indices=null;image=null;depthBuffer=null}};
  }
  function create(canvas){
    let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false})}catch{}
    return gl?webglRenderer(canvas,gl):canvasRenderer(canvas);
  }
  const api=Object.freeze({svg,create,createGeometry,layoutFor,shakeOffset,rotation,modelRotation,transform,bodyColor,shadeSurface,shadowFootprint,shadowOpacity});scope.AppleFruit=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
