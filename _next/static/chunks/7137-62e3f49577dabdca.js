(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[7137],{4390:function(e,t,r){"use strict";r.d(t,{E:function(){return h}});var n=r(1119),i=r(2265),o=r(1448),a=r(9563);let s=e=>e===Object(e)&&!Array.isArray(e)&&"function"!=typeof e;function c(e,t){let r=(0,a.A)(e=>e.gl),n=(0,a.F)(o.TextureLoader,s(e)?Object.values(e):e);return(0,i.useLayoutEffect)(()=>{null==t||t(n)},[t]),(0,i.useEffect)(()=>{if("initTexture"in r){let e=[];Array.isArray(n)?e=n:n instanceof o.Texture?e=[n]:s(n)&&(e=Object.values(n)),e.forEach(e=>{e instanceof o.Texture&&r.initTexture(e)})}},[r,n]),(0,i.useMemo)(()=>{if(!s(e))return n;{let t={},r=0;for(let i in e)t[i]=n[r++];return t}},[e,n])}c.preload=e=>a.F.preload(o.TextureLoader,e),c.clear=e=>a.F.clear(o.TextureLoader,e);let l=parseInt(o.REVISION.replace(/\D+/g,"")),u=function(e,t,r,n){let i=class extends o.ShaderMaterial{constructor(n={}){let i=Object.entries(e);super({uniforms:i.reduce((e,[t,r])=>{let n=o.UniformsUtils.clone({[t]:{value:r}});return{...e,...n}},{}),vertexShader:t,fragmentShader:r}),this.key="",i.forEach(([e])=>Object.defineProperty(this,e,{get:()=>this.uniforms[e].value,set:t=>this.uniforms[e].value=t})),Object.assign(this,n)}};return i.key=o.MathUtils.generateUUID(),i}({color:new o.Color("white"),scale:new o.Vector2(1,1),imageBounds:new o.Vector2(1,1),resolution:1024,map:null,zoom:1,radius:0,grayscale:0,opacity:1},`
  varying vec2 vUv;
  varying vec2 vPos;
  void main() {
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
    vUv = uv;
    vPos = position.xy;
  }
`,`
  // mostly from https://gist.github.com/statico/df64c5d167362ecf7b34fca0b1459a44
  varying vec2 vUv;
  varying vec2 vPos;
  uniform vec2 scale;
  uniform vec2 imageBounds;
  uniform float resolution;
  uniform vec3 color;
  uniform sampler2D map;
  uniform float radius;
  uniform float zoom;
  uniform float grayscale;
  uniform float opacity;
  const vec3 luma = vec3(.299, 0.587, 0.114);
  vec4 toGrayscale(vec4 color, float intensity) {
    return vec4(mix(color.rgb, vec3(dot(color.rgb, luma)), intensity), color.a);
  }
  vec2 aspect(vec2 size) {
    return size / min(size.x, size.y);
  }
  
  const float PI = 3.14159265;
    
  // from https://iquilezles.org/articles/distfunctions
  float udRoundBox( vec2 p, vec2 b, float r ) {
    return length(max(abs(p)-b+r,0.0))-r;
  }

  void main() {
    vec2 s = aspect(scale);
    vec2 i = aspect(imageBounds);
    float rs = s.x / s.y;
    float ri = i.x / i.y;
    vec2 new = rs < ri ? vec2(i.x * s.y / i.y, s.y) : vec2(s.x, i.y * s.x / i.x);
    vec2 offset = (rs < ri ? vec2((new.x - s.x) / 2.0, 0.0) : vec2(0.0, (new.y - s.y) / 2.0)) / new;
    vec2 uv = vUv * s / new + offset;
    vec2 zUv = (uv - vec2(0.5, 0.5)) / zoom + vec2(0.5, 0.5);

    vec2 res = vec2(scale * resolution);
    vec2 halfRes = 0.5 * res;
    float b = udRoundBox(vUv.xy * res - halfRes, halfRes, resolution * radius);    
	  vec3 a = mix(vec3(1.0,0.0,0.0), vec3(0.0,0.0,0.0), smoothstep(0.0, 1.0, b));
    gl_FragColor = toGrayscale(texture2D(map, zUv) * vec4(color, opacity * a), grayscale);
    
    #include <tonemapping_fragment>
    #include <${l>=154?"colorspace_fragment":"encodings_fragment"}>
  }
`),f=i.forwardRef(({children:e,color:t,segments:r=1,scale:o=1,zoom:s=1,grayscale:c=0,opacity:l=1,radius:f=0,texture:d,toneMapped:p,transparent:h,side:m,...v},y)=>{(0,a.e)({ImageMaterial:u});let g=i.useRef(null),b=(0,a.A)(e=>e.size),x=Array.isArray(o)?[o[0],o[1]]:[o,o],w=[d.image.width,d.image.height],S=Math.max(b.width,b.height);return i.useImperativeHandle(y,()=>g.current,[]),i.useLayoutEffect(()=>{g.current.geometry.parameters&&g.current.material.scale.set(x[0]*g.current.geometry.parameters.width,x[1]*g.current.geometry.parameters.height)},[]),i.createElement("mesh",(0,n.Z)({ref:g,scale:Array.isArray(o)?[...o,1]:o},v),i.createElement("planeGeometry",{args:[1,1,r,r]}),i.createElement("imageMaterial",{color:t,map:d,zoom:s,grayscale:c,opacity:l,scale:x,imageBounds:w,resolution:S,radius:f,toneMapped:p,transparent:h,side:m,key:u.key}),e)}),d=i.forwardRef(({url:e,...t},r)=>{let o=c(e);return i.createElement(f,(0,n.Z)({},t,{texture:o,ref:r}))}),p=i.forwardRef(({url:e,...t},r)=>i.createElement(f,(0,n.Z)({},t,{ref:r}))),h=i.forwardRef((e,t)=>{if(e.url)return i.createElement(d,(0,n.Z)({},e,{ref:t}));if(e.texture)return i.createElement(p,(0,n.Z)({},e,{ref:t}));throw Error("<Image /> requires a url or texture")})},2834:function(e,t,r){"use strict";r.d(t,{K4:function(){return S},EJ:function(){return E}});var n=r(1119),i=r(1448),o=r(2265),a=r(9563),s=r(718),c=r.n(s);c().func.isRequired,c().arrayOf(c().oneOfType([c().element,c().func])).isRequired;let l=(e,t)=>{"updateRanges"in e?e.updateRanges[0]=t:e.updateRange=t},u=new i.Matrix4,f=new i.Matrix4,d=[],p=new i.Mesh;class h extends i.Group{constructor(){super(),this.color=new i.Color("white"),this.instance={current:void 0},this.instanceKey={current:void 0}}get geometry(){var e;return null==(e=this.instance.current)?void 0:e.geometry}raycast(e,t){let r=this.instance.current;if(!r||!r.geometry||!r.material)return;p.geometry=r.geometry;let n=r.matrixWorld,o=r.userData.instances.indexOf(this.instanceKey);if(-1!==o&&!(o>r.count)){r.getMatrixAt(o,u),f.multiplyMatrices(n,u),p.matrixWorld=f,r.material instanceof i.Material?p.material.side=r.material.side:p.material.side=r.material[0].side,p.raycast(e,d);for(let e=0,r=d.length;e<r;e++){let r=d[e];r.instanceId=o,r.object=this,t.push(r)}d.length=0}}}let m=o.createContext(null),v=new i.Matrix4,y=new i.Matrix4,g=new i.Matrix4,b=new i.Vector3,x=new i.Quaternion,w=new i.Vector3,S=o.forwardRef(({context:e,children:t,...r},i)=>{o.useMemo(()=>(0,a.e)({PositionMesh:h}),[]);let s=o.useRef();o.useImperativeHandle(i,()=>s.current,[]);let{subscribe:c,getParent:l}=o.useContext(e||m);return o.useLayoutEffect(()=>c(s),[]),o.createElement("positionMesh",(0,n.Z)({instance:l(),instanceKey:s,ref:s},r),t)}),E=o.forwardRef(({children:e,range:t,limit:r=1e3,frames:s=1/0,...c},u)=>{let[{context:f,instance:d}]=o.useState(()=>{let e=o.createContext(null);return{context:e,instance:o.forwardRef((t,r)=>o.createElement(S,(0,n.Z)({context:e},t,{ref:r})))}}),p=o.useRef(null);o.useImperativeHandle(u,()=>p.current,[]);let[h,E]=o.useState([]),[[_,M]]=o.useState(()=>{let e=new Float32Array(16*r);for(let t=0;t<r;t++)g.identity().toArray(e,16*t);return[e,new Float32Array([...Array(3*r)].map(()=>1))]});o.useEffect(()=>{p.current.instanceMatrix.needsUpdate=!0});let P=0,O=0;(0,a.C)(()=>{if(s===1/0||P<s){p.current.updateMatrix(),p.current.updateMatrixWorld(),v.copy(p.current.matrixWorld).invert(),O=Math.min(r,void 0!==t?t:r,h.length),p.current.count=O,l(p.current.instanceMatrix,{offset:0,count:16*O}),l(p.current.instanceColor,{offset:0,count:3*O});for(let e=0;e<h.length;e++){let t=h[e].current;t.matrixWorld.decompose(b,x,w),y.compose(b,x,w).premultiply(v),y.toArray(_,16*e),p.current.instanceMatrix.needsUpdate=!0,t.color.toArray(M,3*e),p.current.instanceColor.needsUpdate=!0}P++}});let C=o.useMemo(()=>({getParent:()=>p,subscribe:e=>(E(t=>[...t,e]),()=>E(t=>t.filter(t=>t.current!==e.current)))}),[]);return o.createElement("instancedMesh",(0,n.Z)({userData:{instances:h},matrixAutoUpdate:!1,ref:p,args:[null,null,0],raycast:()=>null},c),o.createElement("instancedBufferAttribute",{attach:"instanceMatrix",count:_.length/16,array:_,itemSize:16,usage:i.DynamicDrawUsage}),o.createElement("instancedBufferAttribute",{attach:"instanceColor",count:M.length/3,array:M,itemSize:3,usage:i.DynamicDrawUsage}),"function"==typeof e?o.createElement(f.Provider,{value:C},e(d)):o.createElement(m.Provider,{value:C},e))})},3336:function(e,t,r){"use strict";let n,i,o,a;r.d(t,{x:function(){return R}});var s=r(1119),c=r(2265),l=r(1448),u=r(9563);let f=new l.Box3,d=new l.Vector3;class p extends l.InstancedBufferGeometry{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry",this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute("position",new l.Float32BufferAttribute([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute("uv",new l.Float32BufferAttribute([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(e){let t=this.attributes.instanceStart,r=this.attributes.instanceEnd;return void 0!==t&&(t.applyMatrix4(e),r.applyMatrix4(e),t.needsUpdate=!0),null!==this.boundingBox&&this.computeBoundingBox(),null!==this.boundingSphere&&this.computeBoundingSphere(),this}setPositions(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let r=new l.InstancedInterleavedBuffer(t,6,1);return this.setAttribute("instanceStart",new l.InterleavedBufferAttribute(r,3,0)),this.setAttribute("instanceEnd",new l.InterleavedBufferAttribute(r,3,3)),this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e,t=3){let r;e instanceof Float32Array?r=e:Array.isArray(e)&&(r=new Float32Array(e));let n=new l.InstancedInterleavedBuffer(r,2*t,1);return this.setAttribute("instanceColorStart",new l.InterleavedBufferAttribute(n,t,0)),this.setAttribute("instanceColorEnd",new l.InterleavedBufferAttribute(n,t,t)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new l.WireframeGeometry(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){null===this.boundingBox&&(this.boundingBox=new l.Box3);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;void 0!==e&&void 0!==t&&(this.boundingBox.setFromBufferAttribute(e),f.setFromBufferAttribute(t),this.boundingBox.union(f))}computeBoundingSphere(){null===this.boundingSphere&&(this.boundingSphere=new l.Sphere),null===this.boundingBox&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(void 0!==e&&void 0!==t){let r=this.boundingSphere.center;this.boundingBox.getCenter(r);let n=0;for(let i=0,o=e.count;i<o;i++)d.fromBufferAttribute(e,i),n=Math.max(n,r.distanceToSquared(d)),d.fromBufferAttribute(t,i),n=Math.max(n,r.distanceToSquared(d));this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}applyMatrix(e){return console.warn("THREE.LineSegmentsGeometry: applyMatrix() has been renamed to applyMatrix4()."),this.applyMatrix4(e)}}class h extends l.ShaderMaterial{constructor(e){super({type:"LineMaterial",uniforms:l.UniformsUtils.clone(l.UniformsUtils.merge([l.UniformsLib.common,l.UniformsLib.fog,{worldUnits:{value:1},linewidth:{value:1},resolution:{value:new l.Vector2(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}}])),vertexShader:`
				#include <common>
				#include <fog_pars_vertex>
				#include <logdepthbuf_pars_vertex>
				#include <clipping_planes_pars_vertex>

				uniform float linewidth;
				uniform vec2 resolution;

				attribute vec3 instanceStart;
				attribute vec3 instanceEnd;

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
						attribute vec4 instanceColorStart;
						attribute vec4 instanceColorEnd;
					#else
						varying vec3 vLineColor;
						attribute vec3 instanceColorStart;
						attribute vec3 instanceColorEnd;
					#endif
				#endif

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#ifdef USE_DASH

					uniform float dashScale;
					attribute float instanceDistanceStart;
					attribute float instanceDistanceEnd;
					varying float vLineDistance;

				#endif

				void trimSegment( const in vec4 start, inout vec4 end ) {

					// trim end segment so it terminates between the camera plane and the near plane

					// conservative estimate of the near plane
					float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
					float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
					float nearEstimate = - 0.5 * b / a;

					float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

					end.xyz = mix( start.xyz, end.xyz, alpha );

				}

				void main() {

					#ifdef USE_COLOR

						vLineColor = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

					#endif

					#ifdef USE_DASH

						vLineDistance = ( position.y < 0.5 ) ? dashScale * instanceDistanceStart : dashScale * instanceDistanceEnd;
						vUv = uv;

					#endif

					float aspect = resolution.x / resolution.y;

					// camera space
					vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
					vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

					#ifdef WORLD_UNITS

						worldStart = start.xyz;
						worldEnd = end.xyz;

					#else

						vUv = uv;

					#endif

					// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
					// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
					// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
					// perhaps there is a more elegant solution -- WestLangley

					bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

					if ( perspective ) {

						if ( start.z < 0.0 && end.z >= 0.0 ) {

							trimSegment( start, end );

						} else if ( end.z < 0.0 && start.z >= 0.0 ) {

							trimSegment( end, start );

						}

					}

					// clip space
					vec4 clipStart = projectionMatrix * start;
					vec4 clipEnd = projectionMatrix * end;

					// ndc space
					vec3 ndcStart = clipStart.xyz / clipStart.w;
					vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

					// direction
					vec2 dir = ndcEnd.xy - ndcStart.xy;

					// account for clip-space aspect ratio
					dir.x *= aspect;
					dir = normalize( dir );

					#ifdef WORLD_UNITS

						// get the offset direction as perpendicular to the view vector
						vec3 worldDir = normalize( end.xyz - start.xyz );
						vec3 offset;
						if ( position.y < 0.5 ) {

							offset = normalize( cross( start.xyz, worldDir ) );

						} else {

							offset = normalize( cross( end.xyz, worldDir ) );

						}

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						float forwardOffset = dot( worldDir, vec3( 0.0, 0.0, 1.0 ) );

						// don't extend the line if we're rendering dashes because we
						// won't be rendering the endcaps
						#ifndef USE_DASH

							// extend the line bounds to encompass  endcaps
							start.xyz += - worldDir * linewidth * 0.5;
							end.xyz += worldDir * linewidth * 0.5;

							// shift the position of the quad so it hugs the forward edge of the line
							offset.xy -= dir * forwardOffset;
							offset.z += 0.5;

						#endif

						// endcaps
						if ( position.y > 1.0 || position.y < 0.0 ) {

							offset.xy += dir * 2.0 * forwardOffset;

						}

						// adjust for linewidth
						offset *= linewidth * 0.5;

						// set the world position
						worldPos = ( position.y < 0.5 ) ? start : end;
						worldPos.xyz += offset;

						// project the worldpos
						vec4 clip = projectionMatrix * worldPos;

						// shift the depth of the projected points so the line
						// segments overlap neatly
						vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
						clip.z = clipPose.z * clip.w;

					#else

						vec2 offset = vec2( dir.y, - dir.x );
						// undo aspect ratio adjustment
						dir.x /= aspect;
						offset.x /= aspect;

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						// endcaps
						if ( position.y < 0.0 ) {

							offset += - dir;

						} else if ( position.y > 1.0 ) {

							offset += dir;

						}

						// adjust for linewidth
						offset *= linewidth;

						// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
						offset /= resolution.y;

						// select end
						vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

						// back to clip space
						offset *= clip.w;

						clip.xy += offset;

					#endif

					gl_Position = clip;

					vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

					#include <logdepthbuf_vertex>
					#include <clipping_planes_vertex>
					#include <fog_vertex>

				}
			`,fragmentShader:`
				uniform vec3 diffuse;
				uniform float opacity;
				uniform float linewidth;

				#ifdef USE_DASH

					uniform float dashOffset;
					uniform float dashSize;
					uniform float gapSize;

				#endif

				varying float vLineDistance;

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#include <common>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <clipping_planes_pars_fragment>

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
					#else
						varying vec3 vLineColor;
					#endif
				#endif

				vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

					float mua;
					float mub;

					vec3 p13 = p1 - p3;
					vec3 p43 = p4 - p3;

					vec3 p21 = p2 - p1;

					float d1343 = dot( p13, p43 );
					float d4321 = dot( p43, p21 );
					float d1321 = dot( p13, p21 );
					float d4343 = dot( p43, p43 );
					float d2121 = dot( p21, p21 );

					float denom = d2121 * d4343 - d4321 * d4321;

					float numer = d1343 * d4321 - d1321 * d4343;

					mua = numer / denom;
					mua = clamp( mua, 0.0, 1.0 );
					mub = ( d1343 + d4321 * ( mua ) ) / d4343;
					mub = clamp( mub, 0.0, 1.0 );

					return vec2( mua, mub );

				}

				void main() {

					#include <clipping_planes_fragment>

					#ifdef USE_DASH

						if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

						if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

					#endif

					float alpha = opacity;

					#ifdef WORLD_UNITS

						// Find the closest points on the view ray and the line segment
						vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
						vec3 lineDir = worldEnd - worldStart;
						vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

						vec3 p1 = worldStart + lineDir * params.x;
						vec3 p2 = rayEnd * params.y;
						vec3 delta = p1 - p2;
						float len = length( delta );
						float norm = len / linewidth;

						#ifndef USE_DASH

							#ifdef USE_ALPHA_TO_COVERAGE

								float dnorm = fwidth( norm );
								alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

							#else

								if ( norm > 0.5 ) {

									discard;

								}

							#endif

						#endif

					#else

						#ifdef USE_ALPHA_TO_COVERAGE

							// artifacts appear on some hardware if a derivative is taken within a conditional
							float a = vUv.x;
							float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
							float len2 = a * a + b * b;
							float dlen = fwidth( len2 );

							if ( abs( vUv.y ) > 1.0 ) {

								alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

							}

						#else

							if ( abs( vUv.y ) > 1.0 ) {

								float a = vUv.x;
								float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
								float len2 = a * a + b * b;

								if ( len2 > 1.0 ) discard;

							}

						#endif

					#endif

					vec4 diffuseColor = vec4( diffuse, alpha );
					#ifdef USE_COLOR
						#ifdef USE_LINE_COLOR_ALPHA
							diffuseColor *= vLineColor;
						#else
							diffuseColor.rgb *= vLineColor;
						#endif
					#endif

					#include <logdepthbuf_fragment>

					gl_FragColor = diffuseColor;

					#include <tonemapping_fragment>
					#include <${parseInt(l.REVISION.replace(/\D+/g,""))>=154?"colorspace_fragment":"encodings_fragment"}>
					#include <fog_fragment>
					#include <premultiplied_alpha_fragment>

				}
			`,clipping:!0}),this.isLineMaterial=!0,this.onBeforeCompile=function(){this.transparent?this.defines.USE_LINE_COLOR_ALPHA="1":delete this.defines.USE_LINE_COLOR_ALPHA},Object.defineProperties(this,{color:{enumerable:!0,get:function(){return this.uniforms.diffuse.value},set:function(e){this.uniforms.diffuse.value=e}},worldUnits:{enumerable:!0,get:function(){return"WORLD_UNITS"in this.defines},set:function(e){!0===e?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}},linewidth:{enumerable:!0,get:function(){return this.uniforms.linewidth.value},set:function(e){this.uniforms.linewidth.value=e}},dashed:{enumerable:!0,get:function(){return"USE_DASH"in this.defines},set(e){!!e!="USE_DASH"in this.defines&&(this.needsUpdate=!0),!0===e?this.defines.USE_DASH="":delete this.defines.USE_DASH}},dashScale:{enumerable:!0,get:function(){return this.uniforms.dashScale.value},set:function(e){this.uniforms.dashScale.value=e}},dashSize:{enumerable:!0,get:function(){return this.uniforms.dashSize.value},set:function(e){this.uniforms.dashSize.value=e}},dashOffset:{enumerable:!0,get:function(){return this.uniforms.dashOffset.value},set:function(e){this.uniforms.dashOffset.value=e}},gapSize:{enumerable:!0,get:function(){return this.uniforms.gapSize.value},set:function(e){this.uniforms.gapSize.value=e}},opacity:{enumerable:!0,get:function(){return this.uniforms.opacity.value},set:function(e){this.uniforms.opacity.value=e}},resolution:{enumerable:!0,get:function(){return this.uniforms.resolution.value},set:function(e){this.uniforms.resolution.value.copy(e)}},alphaToCoverage:{enumerable:!0,get:function(){return"USE_ALPHA_TO_COVERAGE"in this.defines},set:function(e){!!e!="USE_ALPHA_TO_COVERAGE"in this.defines&&(this.needsUpdate=!0),!0===e?(this.defines.USE_ALPHA_TO_COVERAGE="",this.extensions.derivatives=!0):(delete this.defines.USE_ALPHA_TO_COVERAGE,this.extensions.derivatives=!1)}}}),this.setValues(e)}}let m=new l.Vector3,v=new l.Vector3,y=new l.Vector4,g=new l.Vector4,b=new l.Vector4,x=new l.Vector3,w=new l.Matrix4,S=new l.Line3,E=new l.Vector3,_=new l.Box3,M=new l.Sphere,P=new l.Vector4;function O(e,t,r){return P.set(0,0,-t,1).applyMatrix4(e.projectionMatrix),P.multiplyScalar(1/P.w),P.x=a/r.width,P.y=a/r.height,P.applyMatrix4(e.projectionMatrixInverse),P.multiplyScalar(1/P.w),Math.abs(Math.max(P.x,P.y))}class C extends l.Mesh{constructor(e=new p,t=new h({color:16777215*Math.random()})){super(e,t),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let e=this.geometry,t=e.attributes.instanceStart,r=e.attributes.instanceEnd,n=new Float32Array(2*t.count);for(let e=0,i=0,o=t.count;e<o;e++,i+=2)m.fromBufferAttribute(t,e),v.fromBufferAttribute(r,e),n[i]=0===i?0:n[i-1],n[i+1]=n[i]+m.distanceTo(v);let i=new l.InstancedInterleavedBuffer(n,2,1);return e.setAttribute("instanceDistanceStart",new l.InterleavedBufferAttribute(i,1,0)),e.setAttribute("instanceDistanceEnd",new l.InterleavedBufferAttribute(i,1,1)),this}raycast(e,t){let r,s;let c=this.material.worldUnits,u=e.camera;null!==u||c||console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.');let f=void 0!==e.params.Line2&&e.params.Line2.threshold||0;n=e.ray;let d=this.matrixWorld,p=this.geometry,h=this.material;if(a=h.linewidth+f,i=p.attributes.instanceStart,o=p.attributes.instanceEnd,null===p.boundingSphere&&p.computeBoundingSphere(),M.copy(p.boundingSphere).applyMatrix4(d),c)r=.5*a;else{let e=Math.max(u.near,M.distanceToPoint(n.origin));r=O(u,e,h.resolution)}if(M.radius+=r,!1!==n.intersectsSphere(M)){if(null===p.boundingBox&&p.computeBoundingBox(),_.copy(p.boundingBox).applyMatrix4(d),c)s=.5*a;else{let e=Math.max(u.near,_.distanceToPoint(n.origin));s=O(u,e,h.resolution)}_.expandByScalar(s),!1!==n.intersectsBox(_)&&(c?function(e,t){for(let r=0,s=i.count;r<s;r++){S.start.fromBufferAttribute(i,r),S.end.fromBufferAttribute(o,r);let s=new l.Vector3,c=new l.Vector3;n.distanceSqToSegment(S.start,S.end,c,s),c.distanceTo(s)<.5*a&&t.push({point:c,pointOnLine:s,distance:n.origin.distanceTo(c),object:e,face:null,faceIndex:r,uv:null,uv2:null})}}(this,t):function(e,t,r){let i=t.projectionMatrix,o=e.material.resolution,s=e.matrixWorld,c=e.geometry,u=c.attributes.instanceStart,f=c.attributes.instanceEnd,d=-t.near;n.at(1,b),b.w=1,b.applyMatrix4(t.matrixWorldInverse),b.applyMatrix4(i),b.multiplyScalar(1/b.w),b.x*=o.x/2,b.y*=o.y/2,b.z=0,x.copy(b),w.multiplyMatrices(t.matrixWorldInverse,s);for(let t=0,c=u.count;t<c;t++){if(y.fromBufferAttribute(u,t),g.fromBufferAttribute(f,t),y.w=1,g.w=1,y.applyMatrix4(w),g.applyMatrix4(w),y.z>d&&g.z>d)continue;if(y.z>d){let e=y.z-g.z,t=(y.z-d)/e;y.lerp(g,t)}else if(g.z>d){let e=g.z-y.z,t=(g.z-d)/e;g.lerp(y,t)}y.applyMatrix4(i),g.applyMatrix4(i),y.multiplyScalar(1/y.w),g.multiplyScalar(1/g.w),y.x*=o.x/2,y.y*=o.y/2,g.x*=o.x/2,g.y*=o.y/2,S.start.copy(y),S.start.z=0,S.end.copy(g),S.end.z=0;let c=S.closestPointToPointParameter(x,!0);S.at(c,E);let p=l.MathUtils.lerp(y.z,g.z,c),h=p>=-1&&p<=1,m=x.distanceTo(E)<.5*a;if(h&&m){S.start.fromBufferAttribute(u,t),S.end.fromBufferAttribute(f,t),S.start.applyMatrix4(s),S.end.applyMatrix4(s);let i=new l.Vector3,o=new l.Vector3;n.distanceSqToSegment(S.start,S.end,o,i),r.push({point:o,pointOnLine:i,distance:n.origin.distanceTo(o),object:e,face:null,faceIndex:t,uv:null,uv2:null})}}}(this,u,t))}}}class A extends p{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(e){let t=e.length-3,r=new Float32Array(2*t);for(let n=0;n<t;n+=3)r[2*n]=e[n],r[2*n+1]=e[n+1],r[2*n+2]=e[n+2],r[2*n+3]=e[n+3],r[2*n+4]=e[n+4],r[2*n+5]=e[n+5];return super.setPositions(r),this}setColors(e,t=3){let r=e.length-t,n=new Float32Array(2*r);if(3===t)for(let i=0;i<r;i+=t)n[2*i]=e[i],n[2*i+1]=e[i+1],n[2*i+2]=e[i+2],n[2*i+3]=e[i+3],n[2*i+4]=e[i+4],n[2*i+5]=e[i+5];else for(let i=0;i<r;i+=t)n[2*i]=e[i],n[2*i+1]=e[i+1],n[2*i+2]=e[i+2],n[2*i+3]=e[i+3],n[2*i+4]=e[i+4],n[2*i+5]=e[i+5],n[2*i+6]=e[i+6],n[2*i+7]=e[i+7];return super.setColors(n,t),this}fromLine(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}}class T extends C{constructor(e=new A,t=new h({color:16777215*Math.random()})){super(e,t),this.isLine2=!0,this.type="Line2"}}let R=c.forwardRef(function({points:e,color:t=16777215,vertexColors:r,linewidth:n,lineWidth:i,segments:o,dashed:a,...f},d){var m,v;let y=(0,u.A)(e=>e.size),g=c.useMemo(()=>o?new C:new T,[o]),[b]=c.useState(()=>new h),x=(null==r||null==(m=r[0])?void 0:m.length)===4?4:3,w=c.useMemo(()=>{let n=o?new p:new A,i=e.map(e=>{let t=Array.isArray(e);return e instanceof l.Vector3||e instanceof l.Vector4?[e.x,e.y,e.z]:e instanceof l.Vector2?[e.x,e.y,0]:t&&3===e.length?[e[0],e[1],e[2]]:t&&2===e.length?[e[0],e[1],0]:e});if(n.setPositions(i.flat()),r){t=16777215;let e=r.map(e=>e instanceof l.Color?e.toArray():e);n.setColors(e.flat(),x)}return n},[e,o,r,x]);return c.useLayoutEffect(()=>{g.computeLineDistances()},[e,g]),c.useLayoutEffect(()=>{a?b.defines.USE_DASH="":delete b.defines.USE_DASH,b.needsUpdate=!0},[a,b]),c.useEffect(()=>()=>{w.dispose(),b.dispose()},[w]),c.createElement("primitive",(0,s.Z)({object:g,ref:d},f),c.createElement("primitive",{object:w,attach:"geometry"}),c.createElement("primitive",(0,s.Z)({object:b,attach:"material",color:t,vertexColors:!!r,resolution:[y.width,y.height],linewidth:null!==(v=null!=n?n:i)&&void 0!==v?v:1,dashed:a,transparent:4===x},f)))})},4645:function(e,t,r){"use strict";r.d(t,{q:function(){return h}});var n=r(1119),i=r(2265),o=r(1448);let a=parseInt(o.REVISION.replace(/\D+/g,""));var s=Object.defineProperty,c=(e,t,r)=>t in e?s(e,t,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[t]=r,l=(e,t,r)=>(c(e,"symbol"!=typeof t?t+"":t,r),r);let u={uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new o.Vector3},up:{value:new o.Vector3(0,1,0)}},vertexShader:`
      uniform vec3 sunPosition;
      uniform float rayleigh;
      uniform float turbidity;
      uniform float mieCoefficient;
      uniform vec3 up;

      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      // constants for atmospheric scattering
      const float e = 2.71828182845904523536028747135266249775724709369995957;
      const float pi = 3.141592653589793238462643383279502884197169;

      // wavelength of used primaries, according to preetham
      const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
      // this pre-calcuation replaces older TotalRayleigh(vec3 lambda) function:
      // (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
      const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

      // mie stuff
      // K coefficient for the primaries
      const float v = 4.0;
      const vec3 K = vec3( 0.686, 0.678, 0.666 );
      // MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
      const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

      // earth shadow hack
      // cutoffAngle = pi / 1.95;
      const float cutoffAngle = 1.6110731556870734;
      const float steepness = 1.5;
      const float EE = 1000.0;

      float sunIntensity( float zenithAngleCos ) {
        zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
        return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
      }

      vec3 totalMie( float T ) {
        float c = ( 0.2 * T ) * 10E-18;
        return 0.434 * c * MieConst;
      }

      void main() {

        vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
        vWorldPosition = worldPosition.xyz;

        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        gl_Position.z = gl_Position.w; // set z to camera.far

        vSunDirection = normalize( sunPosition );

        vSunE = sunIntensity( dot( vSunDirection, up ) );

        vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

        float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

      // extinction (absorbtion + out scattering)
      // rayleigh coefficients
        vBetaR = totalRayleigh * rayleighCoefficient;

      // mie coefficients
        vBetaM = totalMie( turbidity ) * mieCoefficient;

      }
    `,fragmentShader:`
      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      uniform float mieDirectionalG;
      uniform vec3 up;

      const vec3 cameraPos = vec3( 0.0, 0.0, 0.0 );

      // constants for atmospheric scattering
      const float pi = 3.141592653589793238462643383279502884197169;

      const float n = 1.0003; // refractive index of air
      const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

      // optical length at zenith for molecules
      const float rayleighZenithLength = 8.4E3;
      const float mieZenithLength = 1.25E3;
      // 66 arc seconds -> degrees, and the cosine of that
      const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

      // 3.0 / ( 16.0 * pi )
      const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
      // 1.0 / ( 4.0 * pi )
      const float ONE_OVER_FOURPI = 0.07957747154594767;

      float rayleighPhase( float cosTheta ) {
        return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
      }

      float hgPhase( float cosTheta, float g ) {
        float g2 = pow( g, 2.0 );
        float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
        return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
      }

      void main() {

        vec3 direction = normalize( vWorldPosition - cameraPos );

      // optical length
      // cutoff angle at 90 to avoid singularity in next formula.
        float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
        float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
        float sR = rayleighZenithLength * inverse;
        float sM = mieZenithLength * inverse;

      // combined extinction factor
        vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

      // in scattering
        float cosTheta = dot( direction, vSunDirection );

        float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
        vec3 betaRTheta = vBetaR * rPhase;

        float mPhase = hgPhase( cosTheta, mieDirectionalG );
        vec3 betaMTheta = vBetaM * mPhase;

        vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
        Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );

      // nightsky
        float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
        float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
        vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
        vec3 L0 = vec3( 0.1 ) * Fex;

      // composition + solar disc
        float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
        L0 += ( vSunE * 19000.0 * Fex ) * sundisk;

        vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

        vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );

        gl_FragColor = vec4( retColor, 1.0 );

      #include <tonemapping_fragment>
      #include <${a>=154?"colorspace_fragment":"encodings_fragment"}>

      }
    `},f=new o.ShaderMaterial({name:"SkyShader",fragmentShader:u.fragmentShader,vertexShader:u.vertexShader,uniforms:o.UniformsUtils.clone(u.uniforms),side:o.BackSide,depthWrite:!1});class d extends o.Mesh{constructor(){super(new o.BoxGeometry(1,1,1),f)}}function p(e,t,r=new o.Vector3){let n=2*Math.PI*(t-.5);return r.x=Math.cos(n),r.y=Math.sin(Math.PI*(e-.5)),r.z=Math.sin(n),r}l(d,"SkyShader",u),l(d,"material",f);let h=i.forwardRef(({inclination:e=.6,azimuth:t=.1,distance:r=1e3,mieCoefficient:a=.005,mieDirectionalG:s=.8,rayleigh:c=.5,turbidity:l=10,sunPosition:u=p(e,t),...f},h)=>{let m=i.useMemo(()=>new o.Vector3().setScalar(r),[r]),[v]=i.useState(()=>new d);return i.createElement("primitive",(0,n.Z)({object:v,ref:h,"material-uniforms-mieCoefficient-value":a,"material-uniforms-mieDirectionalG-value":s,"material-uniforms-rayleigh-value":c,"material-uniforms-sunPosition-value":u,"material-uniforms-turbidity-value":l,scale:m},f))})},5467:function(e,t,r){"use strict";r.d(t,{S:function(){return eS}});var n=r(1119),i=r(2265),o=r(1448),a=r(9563);let s={toVector:(e,t)=>(void 0===e&&(e=t),Array.isArray(e)?e:[e,e]),add:(e,t)=>[e[0]+t[0],e[1]+t[1]],sub:(e,t)=>[e[0]-t[0],e[1]-t[1]],addTo(e,t){e[0]+=t[0],e[1]+=t[1]},subTo(e,t){e[0]-=t[0],e[1]-=t[1]}};function c(e,t,r){return 0===t||Math.abs(t)===1/0?Math.pow(e,5*r):e*t*r/(t+r*e)}function l(e,t,r,n=.15){return 0===n?Math.max(t,Math.min(e,r)):e<t?-c(t-e,r-t,n)+t:e>r?+c(e-r,r-t,n)+r:e}function u(e,t,r){var n;return(t="symbol"==typeof(n=function(e,t){if("object"!=typeof e||null===e)return e;var r=e[Symbol.toPrimitive];if(void 0!==r){var n=r.call(e,t||"default");if("object"!=typeof n)return n;throw TypeError("@@toPrimitive must return a primitive value.")}return("string"===t?String:Number)(e)}(t,"string"))?n:String(n))in e?Object.defineProperty(e,t,{value:r,enumerable:!0,configurable:!0,writable:!0}):e[t]=r,e}function f(e,t){var r=Object.keys(e);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(e);t&&(n=n.filter(function(t){return Object.getOwnPropertyDescriptor(e,t).enumerable})),r.push.apply(r,n)}return r}function d(e){for(var t=1;t<arguments.length;t++){var r=null!=arguments[t]?arguments[t]:{};t%2?f(Object(r),!0).forEach(function(t){u(e,t,r[t])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(r)):f(Object(r)).forEach(function(t){Object.defineProperty(e,t,Object.getOwnPropertyDescriptor(r,t))})}return e}let p={pointer:{start:"down",change:"move",end:"up"},mouse:{start:"down",change:"move",end:"up"},touch:{start:"start",change:"move",end:"end"},gesture:{start:"start",change:"change",end:"end"}};function h(e){return e?e[0].toUpperCase()+e.slice(1):""}let m=["enter","leave"],v=["gotpointercapture","lostpointercapture"];function y(e){return"touches"in e}function g(e){return y(e)?"touch":"pointerType"in e?e.pointerType:"mouse"}function b(e){return y(e)?("touchend"===e.type||"touchcancel"===e.type?e.changedTouches:e.targetTouches)[0]:e}function x(e,t){try{let r=t.clientX-e.clientX,n=t.clientY-e.clientY,i=(t.clientX+e.clientX)/2,o=(t.clientY+e.clientY)/2;return{angle:-(180*Math.atan2(r,n))/Math.PI,distance:Math.hypot(r,n),origin:[i,o]}}catch(e){}return null}function w(e,t){let[r,n]=Array.from(e.touches).filter(e=>t.includes(e.identifier));return x(r,n)}function S(e){let t=b(e);return y(e)?t.identifier:t.pointerId}function E(e){let t=b(e);return[t.clientX,t.clientY]}function _(e){let{deltaX:t,deltaY:r,deltaMode:n}=e;return 1===n?(t*=40,r*=40):2===n&&(t*=800,r*=800),[t,r]}function M(e,...t){return"function"==typeof e?e(...t):e}function P(){}function O(e,t){return Object.assign({},t,e||{})}class C{constructor(e,t,r){this.ctrl=e,this.args=t,this.key=r,this.state||(this.state={},this.computeValues([0,0]),this.computeInitial(),this.init&&this.init(),this.reset())}get state(){return this.ctrl.state[this.key]}set state(e){this.ctrl.state[this.key]=e}get shared(){return this.ctrl.state.shared}get eventStore(){return this.ctrl.gestureEventStores[this.key]}get timeoutStore(){return this.ctrl.gestureTimeoutStores[this.key]}get config(){return this.ctrl.config[this.key]}get sharedConfig(){return this.ctrl.config.shared}get handler(){return this.ctrl.handlers[this.key]}reset(){let{state:e,shared:t,ingKey:r,args:n}=this;t[r]=e._active=e.active=e._blocked=e._force=!1,e._step=[!1,!1],e.intentional=!1,e._movement=[0,0],e._distance=[0,0],e._direction=[0,0],e._delta=[0,0],e._bounds=[[-1/0,1/0],[-1/0,1/0]],e.args=n,e.axis=void 0,e.memo=void 0,e.elapsedTime=e.timeDelta=0,e.direction=[0,0],e.distance=[0,0],e.overflow=[0,0],e._movementBound=[!1,!1],e.velocity=[0,0],e.movement=[0,0],e.delta=[0,0],e.timeStamp=0}start(e){let t=this.state,r=this.config;t._active||(this.reset(),this.computeInitial(),t._active=!0,t.target=e.target,t.currentTarget=e.currentTarget,t.lastOffset=r.from?M(r.from,t):t.offset,t.offset=t.lastOffset,t.startTime=t.timeStamp=e.timeStamp)}computeValues(e){let t=this.state;t._values=e,t.values=this.config.transform(e)}computeInitial(){let e=this.state;e._initial=e._values,e.initial=e.values}compute(e){let{state:t,config:r,shared:n}=this;t.args=this.args;let i=0;if(e&&(t.event=e,r.preventDefault&&e.cancelable&&t.event.preventDefault(),t.type=e.type,n.touches=this.ctrl.pointerIds.size||this.ctrl.touchIds.size,n.locked=!!document.pointerLockElement,Object.assign(n,function(e){let t={};if("buttons"in e&&(t.buttons=e.buttons),"shiftKey"in e){let{shiftKey:r,altKey:n,metaKey:i,ctrlKey:o}=e;Object.assign(t,{shiftKey:r,altKey:n,metaKey:i,ctrlKey:o})}return t}(e)),n.down=n.pressed=n.buttons%2==1||n.touches>0,i=e.timeStamp-t.timeStamp,t.timeStamp=e.timeStamp,t.elapsedTime=t.timeStamp-t.startTime),t._active){let e=t._delta.map(Math.abs);s.addTo(t._distance,e)}this.axisIntent&&this.axisIntent(e);let[o,a]=t._movement,[c,u]=r.threshold,{_step:f,values:d}=t;if(r.hasCustomTransform?(!1===f[0]&&(f[0]=Math.abs(o)>=c&&d[0]),!1===f[1]&&(f[1]=Math.abs(a)>=u&&d[1])):(!1===f[0]&&(f[0]=Math.abs(o)>=c&&Math.sign(o)*c),!1===f[1]&&(f[1]=Math.abs(a)>=u&&Math.sign(a)*u)),t.intentional=!1!==f[0]||!1!==f[1],!t.intentional)return;let p=[0,0];if(r.hasCustomTransform){let[e,t]=d;p[0]=!1!==f[0]?e-f[0]:0,p[1]=!1!==f[1]?t-f[1]:0}else p[0]=!1!==f[0]?o-f[0]:0,p[1]=!1!==f[1]?a-f[1]:0;this.restrictToAxis&&!t._blocked&&this.restrictToAxis(p);let h=t.offset,m=t._active&&!t._blocked||t.active;m&&(t.first=t._active&&!t.active,t.last=!t._active&&t.active,t.active=n[this.ingKey]=t._active,e&&(t.first&&("bounds"in r&&(t._bounds=M(r.bounds,t)),this.setup&&this.setup()),t.movement=p,this.computeOffset()));let[v,y]=t.offset,[[g,b],[x,w]]=t._bounds;t.overflow=[v<g?-1:v>b?1:0,y<x?-1:y>w?1:0],t._movementBound[0]=!!t.overflow[0]&&(!1===t._movementBound[0]?t._movement[0]:t._movementBound[0]),t._movementBound[1]=!!t.overflow[1]&&(!1===t._movementBound[1]?t._movement[1]:t._movementBound[1]);let S=t._active&&r.rubberband||[0,0];if(t.offset=function(e,[t,r],[n,i]){let[[o,a],[s,c]]=e;return[l(t,o,a,n),l(r,s,c,i)]}(t._bounds,t.offset,S),t.delta=s.sub(t.offset,h),this.computeMovement(),m&&(!t.last||i>32)){t.delta=s.sub(t.offset,h);let e=t.delta.map(Math.abs);s.addTo(t.distance,e),t.direction=t.delta.map(Math.sign),t._direction=t._delta.map(Math.sign),!t.first&&i>0&&(t.velocity=[e[0]/i,e[1]/i],t.timeDelta=i)}}emit(){let e=this.state,t=this.shared,r=this.config;if(e._active||this.clean(),(e._blocked||!e.intentional)&&!e._force&&!r.triggerAllEvents)return;let n=this.handler(d(d(d({},t),e),{},{[this.aliasKey]:e.values}));void 0!==n&&(e.memo=n)}clean(){this.eventStore.clean(),this.timeoutStore.clean()}}class A extends C{constructor(...e){super(...e),u(this,"aliasKey","xy")}reset(){super.reset(),this.state.axis=void 0}init(){this.state.offset=[0,0],this.state.lastOffset=[0,0]}computeOffset(){this.state.offset=s.add(this.state.lastOffset,this.state.movement)}computeMovement(){this.state.movement=s.sub(this.state.offset,this.state.lastOffset)}axisIntent(e){let t=this.state,r=this.config;if(!t.axis&&e){let n="object"==typeof r.axisThreshold?r.axisThreshold[g(e)]:r.axisThreshold;t.axis=function([e,t],r){let n=Math.abs(e),i=Math.abs(t);return n>i&&n>r?"x":i>n&&i>r?"y":void 0}(t._movement,n)}t._blocked=(r.lockDirection||!!r.axis)&&!t.axis||!!r.axis&&r.axis!==t.axis}restrictToAxis(e){if(this.config.axis||this.config.lockDirection)switch(this.state.axis){case"x":e[1]=0;break;case"y":e[0]=0}}}let T=e=>e,R={enabled:(e=!0)=>e,eventOptions:(e,t,r)=>d(d({},r.shared.eventOptions),e),preventDefault:(e=!1)=>e,triggerAllEvents:(e=!1)=>e,rubberband(e=0){switch(e){case!0:return[.15,.15];case!1:return[0,0];default:return s.toVector(e)}},from:e=>"function"==typeof e?e:null!=e?s.toVector(e):void 0,transform(e,t,r){let n=e||r.shared.transform;return this.hasCustomTransform=!!n,n||T},threshold:e=>s.toVector(e,0)},I=0,D=d(d({},R),{},{axis(e,t,{axis:r}){if(this.lockDirection="lock"===r,!this.lockDirection)return r},axisThreshold:(e=I)=>e,bounds(e={}){if("function"==typeof e)return t=>D.bounds(e(t));if("current"in e)return()=>e.current;if("function"==typeof HTMLElement&&e instanceof HTMLElement)return e;let{left:t=-1/0,right:r=1/0,top:n=-1/0,bottom:i=1/0}=e;return[[t,r],[n,i]]}}),V={ArrowRight:(e,t=1)=>[e*t,0],ArrowLeft:(e,t=1)=>[-1*e*t,0],ArrowUp:(e,t=1)=>[0,-1*e*t],ArrowDown:(e,t=1)=>[0,e*t]};class k extends A{constructor(...e){super(...e),u(this,"ingKey","dragging")}reset(){super.reset();let e=this.state;e._pointerId=void 0,e._pointerActive=!1,e._keyboardActive=!1,e._preventScroll=!1,e._delayed=!1,e.swipe=[0,0],e.tap=!1,e.canceled=!1,e.cancel=this.cancel.bind(this)}setup(){let e=this.state;if(e._bounds instanceof HTMLElement){let t=e._bounds.getBoundingClientRect(),r=e.currentTarget.getBoundingClientRect(),n={left:t.left-r.left+e.offset[0],right:t.right-r.right+e.offset[0],top:t.top-r.top+e.offset[1],bottom:t.bottom-r.bottom+e.offset[1]};e._bounds=D.bounds(n)}}cancel(){let e=this.state;e.canceled||(e.canceled=!0,e._active=!1,setTimeout(()=>{this.compute(),this.emit()},0))}setActive(){this.state._active=this.state._pointerActive||this.state._keyboardActive}clean(){this.pointerClean(),this.state._pointerActive=!1,this.state._keyboardActive=!1,super.clean()}pointerDown(e){let t=this.config,r=this.state;if(null!=e.buttons&&(Array.isArray(t.pointerButtons)?!t.pointerButtons.includes(e.buttons):-1!==t.pointerButtons&&t.pointerButtons!==e.buttons))return;let n=this.ctrl.setEventIds(e);t.pointerCapture&&e.target.setPointerCapture(e.pointerId),n&&n.size>1&&r._pointerActive||(this.start(e),this.setupPointer(e),r._pointerId=S(e),r._pointerActive=!0,this.computeValues(E(e)),this.computeInitial(),t.preventScrollAxis&&"mouse"!==g(e)?(r._active=!1,this.setupScrollPrevention(e)):t.delay>0?(this.setupDelayTrigger(e),t.triggerAllEvents&&(this.compute(e),this.emit())):this.startPointerDrag(e))}startPointerDrag(e){let t=this.state;t._active=!0,t._preventScroll=!0,t._delayed=!1,this.compute(e),this.emit()}pointerMove(e){let t=this.state,r=this.config;if(!t._pointerActive)return;let n=S(e);if(void 0!==t._pointerId&&n!==t._pointerId)return;let i=E(e);if(document.pointerLockElement===e.target?t._delta=[e.movementX,e.movementY]:(t._delta=s.sub(i,t._values),this.computeValues(i)),s.addTo(t._movement,t._delta),this.compute(e),t._delayed&&t.intentional){this.timeoutStore.remove("dragDelay"),t.active=!1,this.startPointerDrag(e);return}if(r.preventScrollAxis&&!t._preventScroll){if(!t.axis)return;if(t.axis===r.preventScrollAxis||"xy"===r.preventScrollAxis){t._active=!1,this.clean();return}this.timeoutStore.remove("startPointerDrag"),this.startPointerDrag(e);return}this.emit()}pointerUp(e){this.ctrl.setEventIds(e);try{this.config.pointerCapture&&e.target.hasPointerCapture(e.pointerId)&&e.target.releasePointerCapture(e.pointerId)}catch(e){}let t=this.state,r=this.config;if(!t._active||!t._pointerActive)return;let n=S(e);if(void 0!==t._pointerId&&n!==t._pointerId)return;this.state._pointerActive=!1,this.setActive(),this.compute(e);let[i,o]=t._distance;if(t.tap=i<=r.tapsThreshold&&o<=r.tapsThreshold,t.tap&&r.filterTaps)t._force=!0;else{let[e,n]=t._delta,[i,o]=t._movement,[a,s]=r.swipe.velocity,[c,l]=r.swipe.distance,u=r.swipe.duration;if(t.elapsedTime<u){let r=Math.abs(e/t.timeDelta),u=Math.abs(n/t.timeDelta);r>a&&Math.abs(i)>c&&(t.swipe[0]=Math.sign(e)),u>s&&Math.abs(o)>l&&(t.swipe[1]=Math.sign(n))}}this.emit()}pointerClick(e){!this.state.tap&&e.detail>0&&(e.preventDefault(),e.stopPropagation())}setupPointer(e){let t=this.config,r=t.device;t.pointerLock&&e.currentTarget.requestPointerLock(),t.pointerCapture||(this.eventStore.add(this.sharedConfig.window,r,"change",this.pointerMove.bind(this)),this.eventStore.add(this.sharedConfig.window,r,"end",this.pointerUp.bind(this)),this.eventStore.add(this.sharedConfig.window,r,"cancel",this.pointerUp.bind(this)))}pointerClean(){this.config.pointerLock&&document.pointerLockElement===this.state.currentTarget&&document.exitPointerLock()}preventScroll(e){this.state._preventScroll&&e.cancelable&&e.preventDefault()}setupScrollPrevention(e){this.state._preventScroll=!1,"persist"in e&&"function"==typeof e.persist&&e.persist();let t=this.eventStore.add(this.sharedConfig.window,"touch","change",this.preventScroll.bind(this),{passive:!1});this.eventStore.add(this.sharedConfig.window,"touch","end",t),this.eventStore.add(this.sharedConfig.window,"touch","cancel",t),this.timeoutStore.add("startPointerDrag",this.startPointerDrag.bind(this),this.config.preventScrollDelay,e)}setupDelayTrigger(e){this.state._delayed=!0,this.timeoutStore.add("dragDelay",()=>{this.state._step=[0,0],this.startPointerDrag(e)},this.config.delay)}keyDown(e){let t=V[e.key];if(t){let r=this.state,n=e.shiftKey?10:e.altKey?.1:1;this.start(e),r._delta=t(this.config.keyboardDisplacement,n),r._keyboardActive=!0,s.addTo(r._movement,r._delta),this.compute(e),this.emit()}}keyUp(e){e.key in V&&(this.state._keyboardActive=!1,this.setActive(),this.compute(e),this.emit())}bind(e){let t=this.config.device;e(t,"start",this.pointerDown.bind(this)),this.config.pointerCapture&&(e(t,"change",this.pointerMove.bind(this)),e(t,"end",this.pointerUp.bind(this)),e(t,"cancel",this.pointerUp.bind(this)),e("lostPointerCapture","",this.pointerUp.bind(this))),this.config.keys&&(e("key","down",this.keyDown.bind(this)),e("key","up",this.keyUp.bind(this))),this.config.filterTaps&&e("click","",this.pointerClick.bind(this),{capture:!0,passive:!1})}}let z="undefined"!=typeof window&&window.document&&window.document.createElement;function L(){return z&&"ontouchstart"in window}let j={isBrowser:z,gesture:function(){try{return"constructor"in GestureEvent}catch(e){return!1}}(),touch:L(),touchscreen:L()||z&&window.navigator.maxTouchPoints>1,pointer:z&&"onpointerdown"in window,pointerLock:z&&"exitPointerLock"in window.document},U=10,B={mouse:0,touch:0,pen:8},F=d(d({},D),{},{device(e,t,{pointer:{touch:r=!1,lock:n=!1,mouse:i=!1}={}}){return(this.pointerLock=n&&j.pointerLock,j.touch&&r)?"touch":this.pointerLock?"mouse":j.pointer&&!i?"pointer":j.touch?"touch":"mouse"},preventScrollAxis(e,t,{preventScroll:r}){if(this.preventScrollDelay="number"==typeof r?r:r||void 0===r&&e?250:void 0,j.touchscreen&&!1!==r)return e||(void 0!==r?"y":void 0)},pointerCapture(e,t,{pointer:{capture:r=!0,buttons:n=1,keys:i=!0}={}}){return this.pointerButtons=n,this.keys=i,!this.pointerLock&&"pointer"===this.device&&r},threshold(e,t,{filterTaps:r=!1,tapsThreshold:n=3,axis:i}){let o=s.toVector(e,r?n:i?1:0);return this.filterTaps=r,this.tapsThreshold=n,o},swipe({velocity:e=.5,distance:t=50,duration:r=250}={}){return{velocity:this.transform(s.toVector(e)),distance:this.transform(s.toVector(t)),duration:r}},delay(e=0){switch(e){case!0:return 180;case!1:return 0;default:return e}},axisThreshold:e=>e?d(d({},B),e):B,keyboardDisplacement:(e=U)=>e});function N(e){let[t,r]=e.overflow,[n,i]=e._delta,[o,a]=e._direction;(t<0&&n>0&&o<0||t>0&&n<0&&o>0)&&(e._movement[0]=e._movementBound[0]),(r<0&&i>0&&a<0||r>0&&i<0&&a>0)&&(e._movement[1]=e._movementBound[1])}class W extends C{constructor(...e){super(...e),u(this,"ingKey","pinching"),u(this,"aliasKey","da")}init(){this.state.offset=[1,0],this.state.lastOffset=[1,0],this.state._pointerEvents=new Map}reset(){super.reset();let e=this.state;e._touchIds=[],e.canceled=!1,e.cancel=this.cancel.bind(this),e.turns=0}computeOffset(){let{type:e,movement:t,lastOffset:r}=this.state;"wheel"===e?this.state.offset=s.add(t,r):this.state.offset=[(1+t[0])*r[0],t[1]+r[1]]}computeMovement(){let{offset:e,lastOffset:t}=this.state;this.state.movement=[e[0]/t[0],e[1]-t[1]]}axisIntent(){let e=this.state,[t,r]=e._movement;if(!e.axis){let n=30*Math.abs(t)-Math.abs(r);n<0?e.axis="angle":n>0&&(e.axis="scale")}}restrictToAxis(e){this.config.lockDirection&&("scale"===this.state.axis?e[1]=0:"angle"===this.state.axis&&(e[0]=0))}cancel(){let e=this.state;e.canceled||setTimeout(()=>{e.canceled=!0,e._active=!1,this.compute(),this.emit()},0)}touchStart(e){this.ctrl.setEventIds(e);let t=this.state,r=this.ctrl.touchIds;if(t._active&&t._touchIds.every(e=>r.has(e))||r.size<2)return;this.start(e),t._touchIds=Array.from(r).slice(0,2);let n=w(e,t._touchIds);n&&this.pinchStart(e,n)}pointerStart(e){if(null!=e.buttons&&e.buttons%2!=1)return;this.ctrl.setEventIds(e),e.target.setPointerCapture(e.pointerId);let t=this.state,r=t._pointerEvents,n=this.ctrl.pointerIds;if(t._active&&Array.from(r.keys()).every(e=>n.has(e))||(r.size<2&&r.set(e.pointerId,e),t._pointerEvents.size<2))return;this.start(e);let i=x(...Array.from(r.values()));i&&this.pinchStart(e,i)}pinchStart(e,t){this.state.origin=t.origin,this.computeValues([t.distance,t.angle]),this.computeInitial(),this.compute(e),this.emit()}touchMove(e){if(!this.state._active)return;let t=w(e,this.state._touchIds);t&&this.pinchMove(e,t)}pointerMove(e){let t=this.state._pointerEvents;if(t.has(e.pointerId)&&t.set(e.pointerId,e),!this.state._active)return;let r=x(...Array.from(t.values()));r&&this.pinchMove(e,r)}pinchMove(e,t){let r=this.state,n=r._values[1],i=t.angle-n,o=0;Math.abs(i)>270&&(o+=Math.sign(i)),this.computeValues([t.distance,t.angle-360*o]),r.origin=t.origin,r.turns=o,r._movement=[r._values[0]/r._initial[0]-1,r._values[1]-r._initial[1]],this.compute(e),this.emit()}touchEnd(e){this.ctrl.setEventIds(e),this.state._active&&this.state._touchIds.some(e=>!this.ctrl.touchIds.has(e))&&(this.state._active=!1,this.compute(e),this.emit())}pointerEnd(e){let t=this.state;this.ctrl.setEventIds(e);try{e.target.releasePointerCapture(e.pointerId)}catch(e){}t._pointerEvents.has(e.pointerId)&&t._pointerEvents.delete(e.pointerId),t._active&&t._pointerEvents.size<2&&(t._active=!1,this.compute(e),this.emit())}gestureStart(e){e.cancelable&&e.preventDefault();let t=this.state;t._active||(this.start(e),this.computeValues([e.scale,e.rotation]),t.origin=[e.clientX,e.clientY],this.compute(e),this.emit())}gestureMove(e){if(e.cancelable&&e.preventDefault(),!this.state._active)return;let t=this.state;this.computeValues([e.scale,e.rotation]),t.origin=[e.clientX,e.clientY];let r=t._movement;t._movement=[e.scale-1,e.rotation],t._delta=s.sub(t._movement,r),this.compute(e),this.emit()}gestureEnd(e){this.state._active&&(this.state._active=!1,this.compute(e),this.emit())}wheel(e){let t=this.config.modifierKey;(!t||(Array.isArray(t)?t.find(t=>e[t]):e[t]))&&(this.state._active?this.wheelChange(e):this.wheelStart(e),this.timeoutStore.add("wheelEnd",this.wheelEnd.bind(this)))}wheelStart(e){this.start(e),this.wheelChange(e)}wheelChange(e){"uv"in e||!e.cancelable||e.preventDefault();let t=this.state;t._delta=[-_(e)[1]/100*t.offset[0],0],s.addTo(t._movement,t._delta),N(t),this.state.origin=[e.clientX,e.clientY],this.compute(e),this.emit()}wheelEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){let t=this.config.device;t&&(e(t,"start",this[t+"Start"].bind(this)),e(t,"change",this[t+"Move"].bind(this)),e(t,"end",this[t+"End"].bind(this)),e(t,"cancel",this[t+"End"].bind(this)),e("lostPointerCapture","",this[t+"End"].bind(this))),this.config.pinchOnWheel&&e("wheel","",this.wheel.bind(this),{passive:!1})}}let $=d(d({},R),{},{device(e,t,{shared:r,pointer:{touch:n=!1}={}}){if(r.target&&!j.touch&&j.gesture)return"gesture";if(j.touch&&n)return"touch";if(j.touchscreen){if(j.pointer)return"pointer";if(j.touch)return"touch"}},bounds(e,t,{scaleBounds:r={},angleBounds:n={}}){let i=e=>{let t=O(M(r,e),{min:-1/0,max:1/0});return[t.min,t.max]},o=e=>{let t=O(M(n,e),{min:-1/0,max:1/0});return[t.min,t.max]};return"function"!=typeof r&&"function"!=typeof n?[i(),o()]:e=>[i(e),o(e)]},threshold(e,t,r){return this.lockDirection="lock"===r.axis,s.toVector(e,this.lockDirection?[.1,3]:0)},modifierKey:e=>void 0===e?"ctrlKey":e,pinchOnWheel:(e=!0)=>e});class H extends A{constructor(...e){super(...e),u(this,"ingKey","moving")}move(e){this.config.mouseOnly&&"mouse"!==e.pointerType||(this.state._active?this.moveChange(e):this.moveStart(e),this.timeoutStore.add("moveEnd",this.moveEnd.bind(this)))}moveStart(e){this.start(e),this.computeValues(E(e)),this.compute(e),this.computeInitial(),this.emit()}moveChange(e){if(!this.state._active)return;let t=E(e),r=this.state;r._delta=s.sub(t,r._values),s.addTo(r._movement,r._delta),this.computeValues(t),this.compute(e),this.emit()}moveEnd(e){this.state._active&&(this.state._active=!1,this.compute(e),this.emit())}bind(e){e("pointer","change",this.move.bind(this)),e("pointer","leave",this.moveEnd.bind(this))}}let K=d(d({},D),{},{mouseOnly:(e=!0)=>e});class G extends A{constructor(...e){super(...e),u(this,"ingKey","scrolling")}scroll(e){this.state._active||this.start(e),this.scrollChange(e),this.timeoutStore.add("scrollEnd",this.scrollEnd.bind(this))}scrollChange(e){e.cancelable&&e.preventDefault();let t=this.state,r=function(e){var t,r;let{scrollX:n,scrollY:i,scrollLeft:o,scrollTop:a}=e.currentTarget;return[null!==(t=null!=n?n:o)&&void 0!==t?t:0,null!==(r=null!=i?i:a)&&void 0!==r?r:0]}(e);t._delta=s.sub(r,t._values),s.addTo(t._movement,t._delta),this.computeValues(r),this.compute(e),this.emit()}scrollEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){e("scroll","",this.scroll.bind(this))}}class Z extends A{constructor(...e){super(...e),u(this,"ingKey","wheeling")}wheel(e){this.state._active||this.start(e),this.wheelChange(e),this.timeoutStore.add("wheelEnd",this.wheelEnd.bind(this))}wheelChange(e){let t=this.state;t._delta=_(e),s.addTo(t._movement,t._delta),N(t),this.compute(e),this.emit()}wheelEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){e("wheel","",this.wheel.bind(this))}}class X extends A{constructor(...e){super(...e),u(this,"ingKey","hovering")}enter(e){this.config.mouseOnly&&"mouse"!==e.pointerType||(this.start(e),this.computeValues(E(e)),this.compute(e),this.emit())}leave(e){if(this.config.mouseOnly&&"mouse"!==e.pointerType)return;let t=this.state;if(!t._active)return;t._active=!1;let r=E(e);t._movement=t._delta=s.sub(r,t._values),this.computeValues(r),this.compute(e),t.delta=t.movement,this.emit()}bind(e){e("pointer","enter",this.enter.bind(this)),e("pointer","leave",this.leave.bind(this))}}let q=d(d({},D),{},{mouseOnly:(e=!0)=>e}),Y=new Map,Q=new Map;function J(e){Y.set(e.key,e.engine),Q.set(e.key,e.resolver)}let ee={key:"drag",engine:k,resolver:F},et={key:"hover",engine:X,resolver:q},er={key:"move",engine:H,resolver:K},en={key:"pinch",engine:W,resolver:$},ei={key:"scroll",engine:G,resolver:D},eo={key:"wheel",engine:Z,resolver:D},ea={target(e){if(e)return()=>"current"in e?e.current:e},enabled:(e=!0)=>e,window:(e=j.isBrowser?window:void 0)=>e,eventOptions:({passive:e=!0,capture:t=!1}={})=>({passive:e,capture:t}),transform:e=>e},es=["target","eventOptions","window","enabled","transform"];function ec(e={},t){let r={};for(let[n,i]of Object.entries(t))switch(typeof i){case"function":r[n]=i.call(r,e[n],n,e);break;case"object":r[n]=ec(e[n],i);break;case"boolean":i&&(r[n]=e[n])}return r}class el{constructor(e,t){u(this,"_listeners",new Set),this._ctrl=e,this._gestureKey=t}add(e,t,r,n,i){let o=this._listeners,a=function(e,t=""){let r=p[e];return e+(r&&r[t]||t)}(t,r),s=d(d({},this._gestureKey?this._ctrl.config[this._gestureKey].eventOptions:{}),i);e.addEventListener(a,n,s);let c=()=>{e.removeEventListener(a,n,s),o.delete(c)};return o.add(c),c}clean(){this._listeners.forEach(e=>e()),this._listeners.clear()}}class eu{constructor(){u(this,"_timeouts",new Map)}add(e,t,r=140,...n){this.remove(e),this._timeouts.set(e,window.setTimeout(t,r,...n))}remove(e){let t=this._timeouts.get(e);t&&window.clearTimeout(t)}clean(){this._timeouts.forEach(e=>void window.clearTimeout(e)),this._timeouts.clear()}}class ef{constructor(e){u(this,"gestures",new Set),u(this,"_targetEventStore",new el(this)),u(this,"gestureEventStores",{}),u(this,"gestureTimeoutStores",{}),u(this,"handlers",{}),u(this,"config",{}),u(this,"pointerIds",new Set),u(this,"touchIds",new Set),u(this,"state",{shared:{shiftKey:!1,metaKey:!1,ctrlKey:!1,altKey:!1}}),e.drag&&ed(this,"drag"),e.wheel&&ed(this,"wheel"),e.scroll&&ed(this,"scroll"),e.move&&ed(this,"move"),e.pinch&&ed(this,"pinch"),e.hover&&ed(this,"hover")}setEventIds(e){return y(e)?(this.touchIds=new Set(Array.from(e.touches).filter(t=>{var r,n;return t.target===e.currentTarget||(null===(r=e.currentTarget)||void 0===r||null===(n=r.contains)||void 0===n?void 0:n.call(r,t.target))}).map(e=>e.identifier)),this.touchIds):"pointerId"in e?("pointerup"===e.type||"pointercancel"===e.type?this.pointerIds.delete(e.pointerId):"pointerdown"===e.type&&this.pointerIds.add(e.pointerId),this.pointerIds):void 0}applyHandlers(e,t){this.handlers=e,this.nativeHandlers=t}applyConfig(e,t){this.config=function(e,t,r={}){let{target:n,eventOptions:i,window:o,enabled:a,transform:s}=e,c=function(e,t){if(null==e)return{};var r,n,i=function(e,t){if(null==e)return{};var r,n,i={},o=Object.keys(e);for(n=0;n<o.length;n++)r=o[n],t.indexOf(r)>=0||(i[r]=e[r]);return i}(e,t);if(Object.getOwnPropertySymbols){var o=Object.getOwnPropertySymbols(e);for(n=0;n<o.length;n++)r=o[n],!(t.indexOf(r)>=0)&&Object.prototype.propertyIsEnumerable.call(e,r)&&(i[r]=e[r])}return i}(e,es);if(r.shared=ec({target:n,eventOptions:i,window:o,enabled:a,transform:s},ea),t){let e=Q.get(t);r[t]=ec(d({shared:r.shared},c),e)}else for(let e in c){let t=Q.get(e);t&&(r[e]=ec(d({shared:r.shared},c[e]),t))}return r}(e,t,this.config)}clean(){for(let e of(this._targetEventStore.clean(),this.gestures))this.gestureEventStores[e].clean(),this.gestureTimeoutStores[e].clean()}effect(){return this.config.shared.target&&this.bind(),()=>this._targetEventStore.clean()}bind(...e){let t;let r=this.config.shared,n={};if(!r.target||(t=r.target())){if(r.enabled){for(let r of this.gestures){let i=this.config[r],o=ep(n,i.eventOptions,!!t);i.enabled&&new(Y.get(r))(this,e,r).bind(o)}let i=ep(n,r.eventOptions,!!t);for(let t in this.nativeHandlers)i(t,"",r=>this.nativeHandlers[t](d(d({},this.state.shared),{},{event:r,args:e})),void 0,!0)}for(let e in n)n[e]=function(...e){return 0===e.length?P:1===e.length?e[0]:function(){let t;for(let r of e)t=r.apply(this,arguments)||t;return t}}(...n[e]);if(!t)return n;for(let e in n){let{device:r,capture:i,passive:o}=function(e){let t=e.substring(2).toLowerCase(),r=!!~t.indexOf("passive");r&&(t=t.replace("passive",""));let n=v.includes(t)?"capturecapture":"capture",i=!!~t.indexOf(n);return i&&(t=t.replace("capture","")),{device:t,capture:i,passive:r}}(e);this._targetEventStore.add(t,r,"",n[e],{capture:i,passive:o})}}}}function ed(e,t){e.gestures.add(t),e.gestureEventStores[t]=new el(e,t),e.gestureTimeoutStores[t]=new eu}let ep=(e,t,r)=>(n,i,o,a={},s=!1)=>{var c,l;let u=null!==(c=a.capture)&&void 0!==c?c:t.capture,f=null!==(l=a.passive)&&void 0!==l?l:t.passive,d=s?n:function(e,t="",r=!1){let n=p[e],i=n&&n[t]||t;return"on"+h(e)+h(i)+(!function(e=!1,t){return e&&!m.includes(t)}(r,i)?"":"Capture")}(n,i,u);r&&f&&(d+="Passive"),e[d]=e[d]||[],e[d].push(o)},eh=/^on(Drag|Wheel|Scroll|Move|Pinch|Hover)/;function em(e,t,r,n,i,o){if(!e.has(r)||!Y.has(n))return;let a=r+"Start",s=r+"End";i[n]=e=>{let n;return e.first&&a in t&&t[a](e),r in t&&(n=t[r](e)),e.last&&s in t&&t[s](e),n},o[n]=o[n]||{}}let ev=new o.Vector3,ey=new o.Vector2,eg=new o.Vector3,eb=new o.Vector3,ex=new o.Vector3,ew=new o.Plane,eS=i.forwardRef(({autoTransform:e=!0,matrix:t,axisLock:r,dragLimits:s,onHover:c,onDragStart:l,onDrag:u,onDragEnd:f,children:d,dragConfig:p,...h},m)=>{var v,y;let g=(0,a.A)(e=>e.controls),{camera:b,size:x,raycaster:w,invalidate:S}=(0,a.A)(),E=i.useRef(null),_=(v={onHover:({hovering:e})=>c&&c(null!=e&&e),onDragStart:({event:e})=>{g&&(g.enabled=!1);let{point:t}=e;E.current.matrix.decompose(ev,new o.Quaternion,new o.Vector3),eg.copy(t),eb.copy(eg).sub(ev),l&&l(ev),S()},onDrag:({xy:[t,n],intentional:i})=>{if(!i)return;let a=(t-x.left)/x.width*2-1,c=-((n-x.top)/x.height*2)+1;if(ey.set(a,c),w.setFromCamera(ey,b),r)switch(r){case"x":ex.set(1,0,0);break;case"y":ex.set(0,1,0);break;case"z":ex.set(0,0,1)}else b.getWorldDirection(ex).negate();ew.setFromNormalAndCoplanarPoint(ex,eg),w.ray.intersectPlane(ew,eg);let l=E.current.matrix.clone(),f=E.current.matrixWorld.clone(),d=new o.Vector3(eg.x-eb.x,eg.y-eb.y,eg.z-eb.z);if(s&&(d.x=s[0]?Math.max(Math.min(d.x,s[0][1]),s[0][0]):d.x,d.y=s[1]?Math.max(Math.min(d.y,s[1][1]),s[1][0]):d.y,d.z=s[2]?Math.max(Math.min(d.z,s[2][1]),s[2][0]):d.z),e){E.current.matrix.setPosition(d);let e=E.current.matrix.clone().multiply(l.invert()),t=E.current.matrix.clone().multiply(f.invert());u&&u(E.current.matrix,e,E.current.matrixWorld,t)}else{let e=new o.Matrix4().copy(E.current.matrix);e.setPosition(d);let t=e.clone().multiply(l.invert()),r=e.clone().multiply(f.invert());u&&u(e,t,E.current.matrixWorld,r)}S()},onDragEnd:()=>{g&&(g.enabled=!0),f&&f(),S()}},y={drag:{filterTaps:!0,threshold:1,..."object"==typeof p?p:{}}},([ee,en,ei,eo,er,et].forEach(J),function(e,t){let{handlers:r,nativeHandlers:n,config:o}=function(e,t){let[r,n,i]=function(e){let t={},r={},n=new Set;for(let i in e)eh.test(i)?(n.add(RegExp.lastMatch),r[i]=e[i]):t[i]=e[i];return[r,t,n]}(e),o={};return em(i,r,"onDrag","drag",o,t),em(i,r,"onWheel","wheel",o,t),em(i,r,"onScroll","scroll",o,t),em(i,r,"onPinch","pinch",o,t),em(i,r,"onMove","move",o,t),em(i,r,"onHover","hover",o,t),{handlers:o,config:t,nativeHandlers:n}}(e,t||{});return function(e,t={},r,n){let o=i.useMemo(()=>new ef(e),[]);if(o.applyHandlers(e,n),o.applyConfig(t,r),i.useEffect(o.effect.bind(o)),i.useEffect(()=>o.clean.bind(o),[]),void 0===t.target)return o.bind.bind(o)}(r,o,void 0,n)})(v,y||{}));return i.useImperativeHandle(m,()=>E.current,[]),i.useLayoutEffect(()=>{t&&(E.current.matrix=t)},[t]),i.createElement("group",(0,n.Z)({ref:E},_(),{matrix:t,matrixAutoUpdate:!1},h),d)})},3063:function(e,t,r){"use strict";r.d(t,{P:function(){return _}});var n=r(1119),i=r(2265),o=r(1448);let a=new o.Frustum,s=new o.Vector3,c=new o.Vector3,l=new o.Vector3,u=new o.Vector3,f=new o.Vector3,d=new o.Vector3,p=new o.Vector3,h=new o.Vector3,m=new o.Vector3,v=new o.Vector3,y=new o.Vector3,g=new o.Vector3,b=new o.Vector3,x=new o.Vector3;class w{constructor(e,t,r){this.camera=e,this.scene=t,this.startPoint=new o.Vector3,this.endPoint=new o.Vector3,this.collection=[],this.deep=r||Number.MAX_VALUE}select(e,t){return this.startPoint=e||this.startPoint,this.endPoint=t||this.endPoint,this.collection=[],this.updateFrustum(this.startPoint,this.endPoint),this.searchChildInFrustum(a,this.scene),this.collection}updateFrustum(e,t){if(e=e||this.startPoint,t=t||this.endPoint,e.x===t.x&&(t.x+=Number.EPSILON),e.y===t.y&&(t.y+=Number.EPSILON),this.camera.updateProjectionMatrix(),this.camera.updateMatrixWorld(),this.camera.isPerspectiveCamera){c.copy(e),c.x=Math.min(e.x,t.x),c.y=Math.max(e.y,t.y),t.x=Math.max(e.x,t.x),t.y=Math.min(e.y,t.y),l.setFromMatrixPosition(this.camera.matrixWorld),u.copy(c),f.set(t.x,c.y,0),d.copy(t),p.set(c.x,t.y,0),u.unproject(this.camera),f.unproject(this.camera),d.unproject(this.camera),p.unproject(this.camera),g.copy(u).sub(l),b.copy(f).sub(l),x.copy(d).sub(l),g.normalize(),b.normalize(),x.normalize(),g.multiplyScalar(this.deep),b.multiplyScalar(this.deep),x.multiplyScalar(this.deep),g.add(l),b.add(l),x.add(l);var r=a.planes;r[0].setFromCoplanarPoints(l,u,f),r[1].setFromCoplanarPoints(l,f,d),r[2].setFromCoplanarPoints(d,p,l),r[3].setFromCoplanarPoints(p,u,l),r[4].setFromCoplanarPoints(f,d,p),r[5].setFromCoplanarPoints(x,b,g),r[5].normal.multiplyScalar(-1)}else if(this.camera.isOrthographicCamera){let n=Math.min(e.x,t.x),i=Math.max(e.y,t.y),o=Math.max(e.x,t.x),s=Math.min(e.y,t.y);u.set(n,i,-1),f.set(o,i,-1),d.set(o,s,-1),p.set(n,s,-1),h.set(n,i,1),m.set(o,i,1),v.set(o,s,1),y.set(n,s,1),u.unproject(this.camera),f.unproject(this.camera),d.unproject(this.camera),p.unproject(this.camera),h.unproject(this.camera),m.unproject(this.camera),v.unproject(this.camera),y.unproject(this.camera);var r=a.planes;r[0].setFromCoplanarPoints(u,h,m),r[1].setFromCoplanarPoints(f,m,v),r[2].setFromCoplanarPoints(v,y,p),r[3].setFromCoplanarPoints(y,h,u),r[4].setFromCoplanarPoints(f,d,p),r[5].setFromCoplanarPoints(v,m,h),r[5].normal.multiplyScalar(-1)}else console.error("THREE.SelectionBox: Unsupported camera type.")}searchChildInFrustum(e,t){if((t.isMesh||t.isLine||t.isPoints)&&void 0!==t.material&&(null===t.geometry.boundingSphere&&t.geometry.computeBoundingSphere(),s.copy(t.geometry.boundingSphere.center),s.applyMatrix4(t.matrixWorld),e.containsPoint(s)&&this.collection.push(t)),t.children.length>0)for(let r=0;r<t.children.length;r++)this.searchChildInFrustum(e,t.children[r])}}var S=r(9563);let E=i.createContext([]);function _({box:e,multiple:t,children:r,onChange:a,onChangePointerUp:s,border:c="1px solid #55aaff",backgroundColor:l="rgba(75, 160, 255, 0.1)",filter:u=e=>e,...f}){let[d,p]=i.useState(!1),{setEvents:h,camera:m,raycaster:v,gl:y,controls:g,size:b,get:x}=(0,S.A)(),[_,M]=i.useState(!1),[P,O]=i.useReducer((e,{object:t,shift:r})=>void 0===t?[]:Array.isArray(t)?t:r?e.includes(t)?e.filter(e=>e!==t):[t,...e]:e[0]===t?[]:[t],[]);i.useEffect(()=>{d?null==a||a(P):null==s||s(P)},[P,d]);let C=i.useCallback(e=>{e.stopPropagation(),O({object:u([e.object])[0],shift:t&&e.shiftKey})},[]),A=i.useCallback(e=>!_&&O({}),[_]),T=i.useRef(null);return i.useEffect(()=>{if(!e||!t)return;let r=new w(m,T.current),n=document.createElement("div");n.style.pointerEvents="none",n.style.border=c,n.style.backgroundColor=l,n.style.position="fixed";let i=new o.Vector2,a=new o.Vector2,s=new o.Vector2,f=x().events.enabled,d=null==g?void 0:g.enabled,v=!1;function S(e,t){let{offsetX:r,offsetY:n}=e,{width:i,height:o}=b;t.set(r/i*2-1,-(n/o*2)+1)}function E(e){if(e.shiftKey){var t;g&&(g.enabled=!1),h({enabled:!1}),p(v=!0),null==(t=y.domElement.parentElement)||t.appendChild(n),n.style.left=`${e.clientX}px`,n.style.top=`${e.clientY}px`,n.style.width="0px",n.style.height="0px",i.x=e.clientX,i.y=e.clientY,S(e,r.startPoint)}}let _=[];function M(e){if(v){s.x=Math.max(i.x,e.clientX),s.y=Math.max(i.y,e.clientY),a.x=Math.min(i.x,e.clientX),a.y=Math.min(i.y,e.clientY),n.style.left=`${a.x}px`,n.style.top=`${a.y}px`,n.style.width=`${s.x-a.x}px`,n.style.height=`${s.y-a.y}px`,S(e,r.endPoint);let t=r.select().sort(e=>e.uuid).filter(e=>e.isMesh);!function(e,t){if(Object.is(e,t))return!0;if("object"!=typeof e||null===e||"object"!=typeof t||null===t)return!1;let r=Object.keys(e);if(r.length!==Object.keys(t).length)return!1;for(let n=0;n<r.length;n++)if(!Object.prototype.hasOwnProperty.call(t,r[n])||!Object.is(e[r[n]],t[r[n]]))return!1;return!0}(t,_)&&(_=t,O({object:u(t)}))}}function P(e){v&&function(){if(v){var e;g&&(g.enabled=d),h({enabled:f}),p(v=!1),null==(e=n.parentElement)||e.removeChild(n)}}()}return document.addEventListener("pointerdown",E,{passive:!0}),document.addEventListener("pointermove",M,{passive:!0,capture:!0}),document.addEventListener("pointerup",P,{passive:!0}),()=>{document.removeEventListener("pointerdown",E),document.removeEventListener("pointermove",M,!0),document.removeEventListener("pointerup",P)}},[b.width,b.height,v,m,g,y]),i.createElement("group",(0,n.Z)({ref:T,onClick:C,onPointerOver:()=>M(!0),onPointerOut:()=>M(!1),onPointerMissed:A},f),i.createElement(E.Provider,{value:P},r))}},6395:function(e,t,r){"use strict";r.d(t,{J:function(){return ef}});var n=r(1119),i=r(9563),o=r(2265),a=r(1448),s=r(3336),c=r(8328);let l=o.createContext(null),u=new a.Vector3,f=new a.Vector3,d=(e,t,r,n)=>{let i=t.dot(t),o=t.dot(e)-t.dot(r),a=t.dot(n);return 0===a?-o/i:(u.copy(n).multiplyScalar(i/a).sub(t),f.copy(n).multiplyScalar(o/a).add(r).sub(e),-u.dot(f)/u.dot(u))},p=new a.Vector3(0,1,0),h=new a.Matrix4,m=({direction:e,axis:t})=>{let{translation:r,translationLimits:n,annotations:u,annotationsClass:f,depthTest:m,scale:v,lineWidth:y,fixed:g,axisColors:b,hoveredColor:x,opacity:w,onDragStart:S,onDrag:E,onDragEnd:_,userData:M}=o.useContext(l),P=(0,i.A)(e=>e.controls),O=o.useRef(null),C=o.useRef(null),A=o.useRef(null),T=o.useRef(0),[R,I]=o.useState(!1),D=o.useCallback(n=>{u&&(O.current.innerText=`${r.current[t].toFixed(2)}`,O.current.style.display="block"),n.stopPropagation();let i=new a.Matrix4().extractRotation(C.current.matrixWorld),o=n.point.clone(),s=new a.Vector3().setFromMatrixPosition(C.current.matrixWorld),c=e.clone().applyMatrix4(i).normalize();A.current={clickPoint:o,dir:c},T.current=r.current[t],S({component:"Arrow",axis:t,origin:s,directions:[c]}),P&&(P.enabled=!1),n.target.setPointerCapture(n.pointerId)},[u,e,P,S,r,t]),V=o.useCallback(e=>{if(e.stopPropagation(),R||I(!0),A.current){let{clickPoint:i,dir:o}=A.current,[a,s]=(null==n?void 0:n[t])||[void 0,void 0],c=d(i,o,e.ray.origin,e.ray.direction);void 0!==a&&(c=Math.max(c,a-T.current)),void 0!==s&&(c=Math.min(c,s-T.current)),r.current[t]=T.current+c,u&&(O.current.innerText=`${r.current[t].toFixed(2)}`),h.makeTranslation(o.x*c,o.y*c,o.z*c),E(h)}},[u,E,R,r,n,t]),k=o.useCallback(e=>{u&&(O.current.style.display="none"),e.stopPropagation(),A.current=null,_(),P&&(P.enabled=!0),e.target.releasePointerCapture(e.pointerId)},[u,P,_]),z=o.useCallback(e=>{e.stopPropagation(),I(!1)},[]),{cylinderLength:L,coneWidth:j,coneLength:U,matrixL:B}=o.useMemo(()=>{let t=g?y/v*1.6:v/20,r=g?.2:v/5,n=g?1-r:v-r,i=new a.Quaternion().setFromUnitVectors(p,e.clone().normalize());return{cylinderLength:n,coneWidth:t,coneLength:r,matrixL:new a.Matrix4().makeRotationFromQuaternion(i)}},[e,v,y,g]),F=R?x:b[t];return o.createElement("group",{ref:C},o.createElement("group",{matrix:B,matrixAutoUpdate:!1,onPointerDown:D,onPointerMove:V,onPointerUp:k,onPointerOut:z},u&&o.createElement(c.V,{position:[0,-U,0]},o.createElement("div",{style:{display:"none",background:"#151520",color:"white",padding:"6px 8px",borderRadius:7,whiteSpace:"nowrap"},className:f,ref:O})),o.createElement("mesh",{visible:!1,position:[0,(L+U)/2,0],userData:M},o.createElement("cylinderGeometry",{args:[1.4*j,1.4*j,L+U,8,1]})),o.createElement(s.x,{transparent:!0,raycast:()=>null,depthTest:m,points:[0,0,0,0,L,0],lineWidth:y,side:a.DoubleSide,color:F,opacity:w,polygonOffset:!0,renderOrder:1,polygonOffsetFactor:-10,fog:!1}),o.createElement("mesh",{raycast:()=>null,position:[0,L+U/2,0],renderOrder:500},o.createElement("coneGeometry",{args:[j,U,24,1]}),o.createElement("meshBasicMaterial",{transparent:!0,depthTest:m,color:F,opacity:w,polygonOffset:!0,polygonOffsetFactor:-10,fog:!1}))))},v=new a.Vector3,y=new a.Vector3,g=e=>180*e/Math.PI,b=e=>e*Math.PI/180,x=(e,t,r,n,i)=>{v.copy(e).sub(r),y.copy(t).sub(r);let o=n.dot(n),a=i.dot(i),s=v.dot(n)/o,c=v.dot(i)/a,l=y.dot(n)/o;return Math.atan2(y.dot(i)/a,l)-Math.atan2(c,s)},w=(e,t)=>{let r=Math.floor(e/t);return e-(r=r<0?r+1:r)*t},S=e=>{let t=w(e,2*Math.PI);return 1e-6>Math.abs(t)?0:(t<0&&(t+=2*Math.PI),t)},E=new a.Matrix4,_=new a.Vector3,M=new a.Ray,P=new a.Vector3,O=({dir1:e,dir2:t,axis:r})=>{let{rotationLimits:n,annotations:u,annotationsClass:f,depthTest:d,scale:p,lineWidth:h,fixed:m,axisColors:v,hoveredColor:y,opacity:w,onDragStart:O,onDrag:C,onDragEnd:A,userData:T}=o.useContext(l),R=(0,i.A)(e=>e.controls),I=o.useRef(null),D=o.useRef(null),V=o.useRef(0),k=o.useRef(0),z=o.useRef(null),[L,j]=o.useState(!1),U=o.useCallback(e=>{u&&(I.current.innerText=`${g(k.current).toFixed(0)}\xba`,I.current.style.display="block"),e.stopPropagation();let t=e.point.clone(),n=new a.Vector3().setFromMatrixPosition(D.current.matrixWorld),i=new a.Vector3().setFromMatrixColumn(D.current.matrixWorld,0).normalize(),o=new a.Vector3().setFromMatrixColumn(D.current.matrixWorld,1).normalize(),s=new a.Vector3().setFromMatrixColumn(D.current.matrixWorld,2).normalize(),c=new a.Plane().setFromNormalAndCoplanarPoint(s,n);z.current={clickPoint:t,origin:n,e1:i,e2:o,normal:s,plane:c},O({component:"Rotator",axis:r,origin:n,directions:[i,o,s]}),R&&(R.enabled=!1),e.target.setPointerCapture(e.pointerId)},[u,R,O,r]),B=o.useCallback(e=>{if(e.stopPropagation(),L||j(!0),z.current){let{clickPoint:t,origin:i,e1:o,e2:s,normal:c,plane:l}=z.current,[f,d]=(null==n?void 0:n[r])||[void 0,void 0];M.copy(e.ray),M.intersectPlane(l,P),M.direction.negate(),M.intersectPlane(l,P);let p=x(t,P,i,o,s),h=g(p);e.shiftKey&&(p=b(h=10*Math.round(h/10))),void 0!==f&&void 0!==d&&d-f<2*Math.PI?(p=(p=S(p))>Math.PI?p-2*Math.PI:p,p=a.MathUtils.clamp(p,f-V.current,d-V.current),k.current=V.current+p):(k.current=S(V.current+p),k.current=k.current>Math.PI?k.current-2*Math.PI:k.current),u&&(h=g(k.current),I.current.innerText=`${h.toFixed(0)}\xba`),E.makeRotationAxis(c,p),_.copy(i).applyMatrix4(E).sub(i).negate(),E.setPosition(_),C(E)}},[u,C,L,n,r]),F=o.useCallback(e=>{u&&(I.current.style.display="none"),e.stopPropagation(),V.current=k.current,z.current=null,A(),R&&(R.enabled=!0),e.target.releasePointerCapture(e.pointerId)},[u,R,A]),N=o.useCallback(e=>{e.stopPropagation(),j(!1)},[]),W=o.useMemo(()=>{let r=e.clone().normalize(),n=t.clone().normalize();return new a.Matrix4().makeBasis(r,n,r.clone().cross(n))},[e,t]),$=m?.65:.65*p,H=o.useMemo(()=>{let e=[];for(let t=0;t<=32;t++){let r=Math.PI/2*t/32;e.push(new a.Vector3(Math.cos(r)*$,Math.sin(r)*$,0))}return e},[$]);return o.createElement("group",{ref:D,onPointerDown:U,onPointerMove:B,onPointerUp:F,onPointerOut:N,matrix:W,matrixAutoUpdate:!1},u&&o.createElement(c.V,{position:[$,$,0]},o.createElement("div",{style:{display:"none",background:"#151520",color:"white",padding:"6px 8px",borderRadius:7,whiteSpace:"nowrap"},className:f,ref:I})),o.createElement(s.x,{points:H,lineWidth:4*h,visible:!1,userData:T}),o.createElement(s.x,{transparent:!0,raycast:()=>null,depthTest:d,points:H,lineWidth:h,side:a.DoubleSide,color:L?y:v[r],opacity:w,polygonOffset:!0,polygonOffsetFactor:-10,fog:!1}))},C=(e,t,r)=>{let n=Math.abs(e.x)>=Math.abs(e.y)&&Math.abs(e.x)>=Math.abs(e.z)?0:Math.abs(e.y)>=Math.abs(e.x)&&Math.abs(e.y)>=Math.abs(e.z)?1:2,i=[0,1,2].sort((e,r)=>Math.abs(t.getComponent(r))-Math.abs(t.getComponent(e))),o=n===i[0]?i[1]:i[0],a=e.getComponent(n),s=e.getComponent(o),c=t.getComponent(n),l=t.getComponent(o),u=r.getComponent(n),f=(r.getComponent(o)-s/a*u)/(l-s/a*c);return[(u-f*c)/a,f]},A=new a.Ray,T=new a.Vector3,R=new a.Matrix4,I=({dir1:e,dir2:t,axis:r})=>{let{translation:n,translationLimits:u,annotations:f,annotationsClass:d,depthTest:p,scale:h,lineWidth:m,fixed:v,axisColors:y,hoveredColor:g,opacity:b,onDragStart:x,onDrag:w,onDragEnd:S,userData:E}=o.useContext(l),_=(0,i.A)(e=>e.controls),M=o.useRef(null),P=o.useRef(null),O=o.useRef(null),I=o.useRef(0),D=o.useRef(0),[V,k]=o.useState(!1),z=o.useCallback(e=>{f&&(M.current.innerText=`${n.current[(r+1)%3].toFixed(2)}, ${n.current[(r+2)%3].toFixed(2)}`,M.current.style.display="block"),e.stopPropagation();let t=e.point.clone(),i=new a.Vector3().setFromMatrixPosition(P.current.matrixWorld),o=new a.Vector3().setFromMatrixColumn(P.current.matrixWorld,0).normalize(),s=new a.Vector3().setFromMatrixColumn(P.current.matrixWorld,1).normalize(),c=new a.Vector3().setFromMatrixColumn(P.current.matrixWorld,2).normalize(),l=new a.Plane().setFromNormalAndCoplanarPoint(c,i);O.current={clickPoint:t,e1:o,e2:s,plane:l},I.current=n.current[(r+1)%3],D.current=n.current[(r+2)%3],x({component:"Slider",axis:r,origin:i,directions:[o,s,c]}),_&&(_.enabled=!1),e.target.setPointerCapture(e.pointerId)},[f,_,x,r]),L=o.useCallback(e=>{if(e.stopPropagation(),V||k(!0),O.current){let{clickPoint:t,e1:i,e2:o,plane:a}=O.current,[s,c]=(null==u?void 0:u[(r+1)%3])||[void 0,void 0],[l,d]=(null==u?void 0:u[(r+2)%3])||[void 0,void 0];A.copy(e.ray),A.intersectPlane(a,T),A.direction.negate(),A.intersectPlane(a,T),T.sub(t);let[p,h]=C(i,o,T);void 0!==s&&(p=Math.max(p,s-I.current)),void 0!==c&&(p=Math.min(p,c-I.current)),void 0!==l&&(h=Math.max(h,l-D.current)),void 0!==d&&(h=Math.min(h,d-D.current)),n.current[(r+1)%3]=I.current+p,n.current[(r+2)%3]=D.current+h,f&&(M.current.innerText=`${n.current[(r+1)%3].toFixed(2)}, ${n.current[(r+2)%3].toFixed(2)}`),R.makeTranslation(p*i.x+h*o.x,p*i.y+h*o.y,p*i.z+h*o.z),w(R)}},[f,w,V,n,u,r]),j=o.useCallback(e=>{f&&(M.current.style.display="none"),e.stopPropagation(),O.current=null,S(),_&&(_.enabled=!0),e.target.releasePointerCapture(e.pointerId)},[f,_,S]),U=o.useCallback(e=>{e.stopPropagation(),k(!1)},[]),B=o.useMemo(()=>{let r=e.clone().normalize(),n=t.clone().normalize();return new a.Matrix4().makeBasis(r,n,r.clone().cross(n))},[e,t]),F=v?1/7:h/7,N=v?.225:.225*h,W=V?g:y[r],$=o.useMemo(()=>[new a.Vector3(0,0,0),new a.Vector3(0,N,0),new a.Vector3(N,N,0),new a.Vector3(N,0,0),new a.Vector3(0,0,0)],[N]);return o.createElement("group",{ref:P,matrix:B,matrixAutoUpdate:!1},f&&o.createElement(c.V,{position:[0,0,0]},o.createElement("div",{style:{display:"none",background:"#151520",color:"white",padding:"6px 8px",borderRadius:7,whiteSpace:"nowrap"},className:d,ref:M})),o.createElement("group",{position:[1.7*F,1.7*F,0]},o.createElement("mesh",{visible:!0,onPointerDown:z,onPointerMove:L,onPointerUp:j,onPointerOut:U,scale:N,userData:E},o.createElement("planeGeometry",null),o.createElement("meshBasicMaterial",{transparent:!0,depthTest:p,color:W,polygonOffset:!0,polygonOffsetFactor:-10,side:a.DoubleSide,fog:!1})),o.createElement(s.x,{position:[-N/2,-N/2,0],transparent:!0,depthTest:p,points:$,lineWidth:m,color:W,opacity:b,polygonOffset:!0,polygonOffsetFactor:-10,userData:E,fog:!1})))},D=new a.Vector3,V=new a.Vector3,k=new a.Vector3,z=(e,t,r)=>{let n=r.width/2,i=r.height/2;t.updateMatrixWorld(!1);let o=e.project(t);return o.x=o.x*n+n,o.y=-(o.y*i)+i,o},L=(e,t,r,n=1)=>{let i=D.set(e.x/r.width*2-1,-(e.y/r.height*2)+1,n);return i.unproject(t),i},j=(e,t,r,n)=>{let i=z(k.copy(e),r,n),o=0;for(let a=0;a<2;++a){let s=V.copy(i).setComponent(a,i.getComponent(a)+t),c=L(s,r,n,s.z);o=Math.max(o,e.distanceTo(c))}return o},U=new a.Vector3,B=new a.Vector3,F=(e,t,r,n)=>{let i=t.dot(t),o=t.dot(e)-t.dot(r),a=t.dot(n);return 0===a?-o/i:(U.copy(n).multiplyScalar(i/a).sub(t),B.copy(n).multiplyScalar(o/a).add(r).sub(e),-U.dot(B)/U.dot(U))},N=new a.Vector3(0,1,0),W=new a.Vector3,$=new a.Matrix4,H=({direction:e,axis:t})=>{let{scaleLimits:r,annotations:n,annotationsClass:s,depthTest:u,scale:f,lineWidth:d,fixed:p,axisColors:h,hoveredColor:m,opacity:v,onDragStart:y,onDrag:g,onDragEnd:b,userData:x}=o.useContext(l),w=(0,i.A)(e=>e.size),S=(0,i.A)(e=>e.controls),E=o.useRef(null),_=o.useRef(null),M=o.useRef(null),P=o.useRef(1),O=o.useRef(1),C=o.useRef(null),[A,T]=o.useState(!1),R=p?1.2:1.2*f,I=o.useCallback(r=>{n&&(E.current.innerText=`${O.current.toFixed(2)}`,E.current.style.display="block"),r.stopPropagation();let i=new a.Matrix4().extractRotation(_.current.matrixWorld),o=r.point.clone(),s=new a.Vector3().setFromMatrixPosition(_.current.matrixWorld),c=e.clone().applyMatrix4(i).normalize(),l=_.current.matrixWorld.clone(),u=l.clone().invert(),d=p?1/j(_.current.getWorldPosition(U),f,r.camera,w):1;C.current={clickPoint:o,dir:c,mPLG:l,mPLGInv:u,offsetMultiplier:d},y({component:"Sphere",axis:t,origin:s,directions:[c]}),S&&(S.enabled=!1),r.target.setPointerCapture(r.pointerId)},[n,S,e,y,t,p,f,w]),D=o.useCallback(e=>{if(e.stopPropagation(),A||T(!0),C.current){let{clickPoint:i,dir:o,mPLG:a,mPLGInv:s,offsetMultiplier:c}=C.current,[l,u]=(null==r?void 0:r[t])||[1e-5,void 0],d=F(i,o,e.ray.origin,e.ray.direction)*c,h=Math.pow(2,.2*(p?d:d/f));e.shiftKey&&(h=Math.round(10*h)/10),h=Math.max(h,l/P.current),void 0!==u&&(h=Math.min(h,u/P.current)),O.current=P.current*h,M.current.position.set(0,R+d,0),n&&(E.current.innerText=`${O.current.toFixed(2)}`),W.set(1,1,1),W.setComponent(t,h),$.makeScale(W.x,W.y,W.z).premultiply(a).multiply(s),g($)}},[n,R,g,A,r,t]),V=o.useCallback(e=>{n&&(E.current.style.display="none"),e.stopPropagation(),P.current=O.current,C.current=null,M.current.position.set(0,R,0),b(),S&&(S.enabled=!0),e.target.releasePointerCapture(e.pointerId)},[n,S,b,R]),k=o.useCallback(e=>{e.stopPropagation(),T(!1)},[]),{radius:z,matrixL:L}=o.useMemo(()=>{let t=p?d/f*1.8:f/22.5,r=new a.Quaternion().setFromUnitVectors(N,e.clone().normalize());return{radius:t,matrixL:new a.Matrix4().makeRotationFromQuaternion(r)}},[e,f,d,p]),B=A?m:h[t];return o.createElement("group",{ref:_},o.createElement("group",{matrix:L,matrixAutoUpdate:!1,onPointerDown:I,onPointerMove:D,onPointerUp:V,onPointerOut:k},n&&o.createElement(c.V,{position:[0,R/2,0]},o.createElement("div",{style:{display:"none",background:"#151520",color:"white",padding:"6px 8px",borderRadius:7,whiteSpace:"nowrap"},className:s,ref:E})),o.createElement("mesh",{ref:M,position:[0,R,0],renderOrder:500,userData:x},o.createElement("sphereGeometry",{args:[z,12,12]}),o.createElement("meshBasicMaterial",{transparent:!0,depthTest:u,color:B,opacity:v,polygonOffset:!0,polygonOffsetFactor:-10}))))},K=new a.Matrix4,G=new a.Matrix4,Z=new a.Matrix4,X=new a.Matrix4,q=new a.Matrix4,Y=new a.Matrix4,Q=new a.Matrix4,J=new a.Matrix4,ee=new a.Matrix4,et=new a.Box3,er=new a.Box3,en=new a.Vector3,ei=new a.Vector3,eo=new a.Vector3,ea=new a.Vector3,es=new a.Vector3,ec=new a.Vector3(1,0,0),el=new a.Vector3(0,1,0),eu=new a.Vector3(0,0,1),ef=o.forwardRef(({enabled:e=!0,matrix:t,onDragStart:r,onDrag:s,onDragEnd:c,autoTransform:u=!0,anchor:f,disableAxes:d=!1,disableSliders:p=!1,disableRotations:h=!1,disableScaling:v=!1,activeAxes:y=[!0,!0,!0],offset:g=[0,0,0],rotation:b=[0,0,0],scale:x=1,lineWidth:w=4,fixed:S=!1,translationLimits:E,rotationLimits:_,scaleLimits:M,depthTest:P=!0,axisColors:C=["#ff2060","#20df80","#2080ff"],hoveredColor:A="#ffff40",annotations:T=!1,annotationsClass:R,opacity:D=1,visible:V=!0,userData:k,children:z,...L},U)=>{let B=(0,i.A)(e=>e.invalidate),F=o.useRef(null),N=o.useRef(null),W=o.useRef(null),$=o.useRef(null),ef=o.useRef([0,0,0]),ed=o.useRef(new a.Vector3(1,1,1)),ep=o.useRef(new a.Vector3(1,1,1));o.useLayoutEffect(()=>{f&&($.current.updateWorldMatrix(!0,!0),X.copy($.current.matrixWorld).invert(),et.makeEmpty(),$.current.traverse(e=>{e.geometry&&(e.geometry.boundingBox||e.geometry.computeBoundingBox(),Y.copy(e.matrixWorld).premultiply(X),er.copy(e.geometry.boundingBox),er.applyMatrix4(Y),et.union(er))}),en.copy(et.max).add(et.min).multiplyScalar(.5),ei.copy(et.max).sub(et.min).multiplyScalar(.5),eo.copy(ei).multiply(new a.Vector3(...f)).add(en),ea.set(...g).add(eo),W.current.position.copy(ea),B())});let eh=o.useMemo(()=>({onDragStart:e=>{K.copy(N.current.matrix),G.copy(N.current.matrixWorld),r&&r(e),B()},onDrag:e=>{Z.copy(F.current.matrixWorld),X.copy(Z).invert(),q.copy(G).premultiply(e),Y.copy(q).premultiply(X),Q.copy(K).invert(),J.copy(Y).multiply(Q),u&&N.current.matrix.copy(Y),s&&s(Y,J,q,e),B()},onDragEnd:()=>{c&&c(),B()},translation:ef,translationLimits:E,rotationLimits:_,axisColors:C,hoveredColor:A,opacity:D,scale:x,lineWidth:w,fixed:S,depthTest:P,userData:k,annotations:T,annotationsClass:R}),[r,s,c,ef,E,_,M,P,x,w,S,...C,A,D,k,u,T,R]),em=new a.Vector3;return(0,i.C)(e=>{if(S){let t=j(W.current.getWorldPosition(em),x,e.camera,e.size);ed.current.setScalar(t)}t&&t instanceof a.Matrix4&&(N.current.matrix=t),N.current.updateWorldMatrix(!0,!0),ee.makeRotationFromEuler(W.current.rotation).setPosition(W.current.position).premultiply(N.current.matrixWorld),ep.current.setFromMatrixScale(ee),es.copy(ed.current).divide(ep.current),(Math.abs(W.current.scale.x-es.x)>1e-4||Math.abs(W.current.scale.y-es.y)>1e-4||Math.abs(W.current.scale.z-es.z)>1e-4)&&(W.current.scale.copy(es),e.invalidate())}),o.useImperativeHandle(U,()=>N.current,[]),o.createElement(l.Provider,{value:eh},o.createElement("group",{ref:F},o.createElement("group",(0,n.Z)({ref:N,matrix:t,matrixAutoUpdate:!1},L),o.createElement("group",{visible:V,ref:W,position:g,rotation:b},e&&o.createElement(o.Fragment,null,!d&&y[0]&&o.createElement(m,{axis:0,direction:ec}),!d&&y[1]&&o.createElement(m,{axis:1,direction:el}),!d&&y[2]&&o.createElement(m,{axis:2,direction:eu}),!p&&y[0]&&y[1]&&o.createElement(I,{axis:2,dir1:ec,dir2:el}),!p&&y[0]&&y[2]&&o.createElement(I,{axis:1,dir1:eu,dir2:ec}),!p&&y[2]&&y[1]&&o.createElement(I,{axis:0,dir1:el,dir2:eu}),!h&&y[0]&&y[1]&&o.createElement(O,{axis:2,dir1:ec,dir2:el}),!h&&y[0]&&y[2]&&o.createElement(O,{axis:1,dir1:eu,dir2:ec}),!h&&y[2]&&y[1]&&o.createElement(O,{axis:0,dir1:el,dir2:eu}),!v&&y[0]&&o.createElement(H,{axis:0,direction:ec}),!v&&y[1]&&o.createElement(H,{axis:1,direction:el}),!v&&y[2]&&o.createElement(H,{axis:2,direction:eu}))),o.createElement("group",{ref:$},z))))})},6728:function(e,t,r){"use strict";r.d(t,{Oq:function(){return f},dO:function(){return s},jn:function(){return i},iz:function(){return d},Dz:function(){return n},cv:function(){return l},oc:function(){return u}});var n=function(e){var t=e.top,r=e.right,n=e.bottom,i=e.left;return{top:t,right:r,bottom:n,left:i,width:r-i,height:n-t,x:i,y:t,center:{x:(r+i)/2,y:(n+t)/2}}},i=function(e,t){return{top:e.top-t.top,left:e.left-t.left,bottom:e.bottom+t.bottom,right:e.right+t.right}},o=function(e,t){return{top:e.top+t.top,left:e.left+t.left,bottom:e.bottom-t.bottom,right:e.right-t.right}},a={top:0,right:0,bottom:0,left:0},s=function(e){var t=e.borderBox,r=e.margin,s=void 0===r?a:r,c=e.border,l=void 0===c?a:c,u=e.padding,f=void 0===u?a:u,d=n(i(t,s)),p=n(o(t,l)),h=n(o(p,f));return{marginBox:d,borderBox:n(t),paddingBox:p,contentBox:h,margin:s,border:l,padding:f}},c=function(e){var t=e.slice(0,-2);if("px"!==e.slice(-2))return 0;var r=Number(t);return isNaN(r)&&function(e,t){if(!e)throw Error("Invariant failed")}(!1),r},l=function(e,t){var r=e.borderBox,n=e.border,i=e.margin,o=e.padding;return s({borderBox:{top:r.top+t.y,left:r.left+t.x,bottom:r.bottom+t.y,right:r.right+t.x},border:n,margin:i,padding:o})},u=function(e,t){return void 0===t&&(t={x:window.pageXOffset,y:window.pageYOffset}),l(e,t)},f=function(e,t){return s({borderBox:e,margin:{top:c(t.marginTop),right:c(t.marginRight),bottom:c(t.marginBottom),left:c(t.marginLeft)},padding:{top:c(t.paddingTop),right:c(t.paddingRight),bottom:c(t.paddingBottom),left:c(t.paddingLeft)},border:{top:c(t.borderTopWidth),right:c(t.borderRightWidth),bottom:c(t.borderBottomWidth),left:c(t.borderLeftWidth)}})},d=function(e){return f(e.getBoundingClientRect(),window.getComputedStyle(e))}},3285:function(e,t,r){"use strict";var n=r(4851),i={childContextTypes:!0,contextType:!0,contextTypes:!0,defaultProps:!0,displayName:!0,getDefaultProps:!0,getDerivedStateFromError:!0,getDerivedStateFromProps:!0,mixins:!0,propTypes:!0,type:!0},o={name:!0,length:!0,prototype:!0,caller:!0,callee:!0,arguments:!0,arity:!0},a={$$typeof:!0,compare:!0,defaultProps:!0,displayName:!0,propTypes:!0,type:!0},s={};function c(e){return n.isMemo(e)?a:s[e.$$typeof]||i}s[n.ForwardRef]={$$typeof:!0,render:!0,defaultProps:!0,displayName:!0,propTypes:!0},s[n.Memo]=a;var l=Object.defineProperty,u=Object.getOwnPropertyNames,f=Object.getOwnPropertySymbols,d=Object.getOwnPropertyDescriptor,p=Object.getPrototypeOf,h=Object.prototype;e.exports=function e(t,r,n){if("string"!=typeof r){if(h){var i=p(r);i&&i!==h&&e(t,i,n)}var a=u(r);f&&(a=a.concat(f(r)));for(var s=c(t),m=c(r),v=0;v<a.length;++v){var y=a[v];if(!o[y]&&!(n&&n[y])&&!(m&&m[y])&&!(s&&s[y])){var g=d(r,y);try{l(t,y,g)}catch(e){}}}}return t}},1410:function(e,t,r){"use strict";r.d(t,{Z:function(){return o}});var n=Number.isNaN||function(e){return"number"==typeof e&&e!=e};function i(e,t){if(e.length!==t.length)return!1;for(var r,i,o=0;o<e.length;o++)if(!((r=e[o])===(i=t[o])||n(r)&&n(i)))return!1;return!0}function o(e,t){void 0===t&&(t=i);var r=null;function n(){for(var n=[],i=0;i<arguments.length;i++)n[i]=arguments[i];if(r&&r.lastThis===this&&t(n,r.lastArgs))return r.lastResult;var o=e.apply(this,n);return r={lastResult:o,lastArgs:n,lastThis:this},o}return n.clear=function(){r=null},n}},8049:function(e,t,r){"use strict";var n=r(4397);function i(){}function o(){}o.resetWarningCache=i,e.exports=function(){function e(e,t,r,i,o,a){if(a!==n){var s=Error("Calling PropTypes validators directly is not supported by the `prop-types` package. Use PropTypes.checkPropTypes() to call them. Read more at http://fb.me/use-check-prop-types");throw s.name="Invariant Violation",s}}function t(){return e}e.isRequired=e;var r={array:e,bigint:e,bool:e,func:e,number:e,object:e,string:e,symbol:e,any:e,arrayOf:t,element:e,elementType:e,instanceOf:t,node:e,objectOf:t,oneOf:t,oneOfType:t,shape:t,exact:t,checkPropTypes:o,resetWarningCache:i};return r.PropTypes=r,r}},718:function(e,t,r){e.exports=r(8049)()},4397:function(e){"use strict";e.exports="SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED"},4119:function(e,t){"use strict";t.Z=function(e){var t=[],r=null,n=function(){for(var n=arguments.length,i=Array(n),o=0;o<n;o++)i[o]=arguments[o];t=i,r||(r=requestAnimationFrame(function(){r=null,e.apply(void 0,t)}))};return n.cancel=function(){r&&(cancelAnimationFrame(r),r=null)},n}},3126:function(e,t){"use strict";var r="function"==typeof Symbol&&Symbol.for,n=r?Symbol.for("react.element"):60103,i=r?Symbol.for("react.portal"):60106,o=r?Symbol.for("react.fragment"):60107,a=r?Symbol.for("react.strict_mode"):60108,s=r?Symbol.for("react.profiler"):60114,c=r?Symbol.for("react.provider"):60109,l=r?Symbol.for("react.context"):60110,u=r?Symbol.for("react.async_mode"):60111,f=r?Symbol.for("react.concurrent_mode"):60111,d=r?Symbol.for("react.forward_ref"):60112,p=r?Symbol.for("react.suspense"):60113,h=r?Symbol.for("react.suspense_list"):60120,m=r?Symbol.for("react.memo"):60115,v=r?Symbol.for("react.lazy"):60116,y=r?Symbol.for("react.block"):60121,g=r?Symbol.for("react.fundamental"):60117,b=r?Symbol.for("react.responder"):60118,x=r?Symbol.for("react.scope"):60119;function w(e){if("object"==typeof e&&null!==e){var t=e.$$typeof;switch(t){case n:switch(e=e.type){case u:case f:case o:case s:case a:case p:return e;default:switch(e=e&&e.$$typeof){case l:case d:case v:case m:case c:return e;default:return t}}case i:return t}}}function S(e){return w(e)===f}t.AsyncMode=u,t.ConcurrentMode=f,t.ContextConsumer=l,t.ContextProvider=c,t.Element=n,t.ForwardRef=d,t.Fragment=o,t.Lazy=v,t.Memo=m,t.Portal=i,t.Profiler=s,t.StrictMode=a,t.Suspense=p,t.isAsyncMode=function(e){return S(e)||w(e)===u},t.isConcurrentMode=S,t.isContextConsumer=function(e){return w(e)===l},t.isContextProvider=function(e){return w(e)===c},t.isElement=function(e){return"object"==typeof e&&null!==e&&e.$$typeof===n},t.isForwardRef=function(e){return w(e)===d},t.isFragment=function(e){return w(e)===o},t.isLazy=function(e){return w(e)===v},t.isMemo=function(e){return w(e)===m},t.isPortal=function(e){return w(e)===i},t.isProfiler=function(e){return w(e)===s},t.isStrictMode=function(e){return w(e)===a},t.isSuspense=function(e){return w(e)===p},t.isValidElementType=function(e){return"string"==typeof e||"function"==typeof e||e===o||e===f||e===s||e===a||e===p||e===h||"object"==typeof e&&null!==e&&(e.$$typeof===v||e.$$typeof===m||e.$$typeof===c||e.$$typeof===l||e.$$typeof===d||e.$$typeof===g||e.$$typeof===b||e.$$typeof===x||e.$$typeof===y)},t.typeOf=w},4851:function(e,t,r){"use strict";e.exports=r(3126)},841:function(e,t,r){"use strict";r.d(t,{zt:function(){return D},$j:function(){return I}});var n=r(2558),i=r(5195),o=r(4887);let a=function(e){e()},s=()=>a;var c=r(2265);let l=Symbol.for("react-redux-context"),u="undefined"!=typeof globalThis?globalThis:{},f=function(){var e;if(!c.createContext)return{};let t=null!=(e=u[l])?e:u[l]=new Map,r=t.get(c.createContext);return r||(r=c.createContext(null),t.set(c.createContext,r)),r}();var d=r(1119);function p(e,t){if(null==e)return{};var r={};for(var n in e)if(Object.prototype.hasOwnProperty.call(e,n)){if(t.indexOf(n)>=0)continue;r[n]=e[n]}return r}var h=r(3285),m=r.n(h),v=r(3446);let y=["initMapStateToProps","initMapDispatchToProps","initMergeProps"];function g(e){return function(t){let r=e(t);function n(){return r}return n.dependsOnOwnProps=!1,n}}function b(e){return e.dependsOnOwnProps?!!e.dependsOnOwnProps:1!==e.length}function x(e,t){return function(t,{displayName:r}){let n=function(e,t){return n.dependsOnOwnProps?n.mapToProps(e,t):n.mapToProps(e,void 0)};return n.dependsOnOwnProps=!0,n.mapToProps=function(t,r){n.mapToProps=e,n.dependsOnOwnProps=b(e);let i=n(t,r);return"function"==typeof i&&(n.mapToProps=i,n.dependsOnOwnProps=b(i),i=n(t,r)),i},n}}function w(e,t){return(r,n)=>{throw Error(`Invalid value of type ${typeof e} for ${t} argument when connecting component ${n.wrappedComponentName}.`)}}function S(e,t,r){return(0,d.Z)({},r,e,t)}let E={notify(){},get:()=>[]};function _(e,t){let r;let n=E,i=0,o=!1;function a(){u.onStateChange&&u.onStateChange()}function c(){i++,r||(r=t?t.addNestedSub(a):e.subscribe(a),n=function(){let e=s(),t=null,r=null;return{clear(){t=null,r=null},notify(){e(()=>{let e=t;for(;e;)e.callback(),e=e.next})},get(){let e=[],r=t;for(;r;)e.push(r),r=r.next;return e},subscribe(e){let n=!0,i=r={callback:e,next:null,prev:r};return i.prev?i.prev.next=i:t=i,function(){n&&null!==t&&(n=!1,i.next?i.next.prev=i.prev:r=i.prev,i.prev?i.prev.next=i.next:t=i.next)}}}}())}function l(){i--,r&&0===i&&(r(),r=void 0,n.clear(),n=E)}let u={addNestedSub:function(e){c();let t=n.subscribe(e),r=!1;return()=>{r||(r=!0,t(),l())}},notifyNestedSubs:function(){n.notify()},handleChangeWrapper:a,isSubscribed:function(){return o},trySubscribe:function(){o||(o=!0,c())},tryUnsubscribe:function(){o&&(o=!1,l())},getListeners:()=>n};return u}let M="undefined"!=typeof window&&void 0!==window.document&&void 0!==window.document.createElement?c.useLayoutEffect:c.useEffect;function P(e,t){return e===t?0!==e||0!==t||1/e==1/t:e!=e&&t!=t}function O(e,t){if(P(e,t))return!0;if("object"!=typeof e||null===e||"object"!=typeof t||null===t)return!1;let r=Object.keys(e),n=Object.keys(t);if(r.length!==n.length)return!1;for(let n=0;n<r.length;n++)if(!Object.prototype.hasOwnProperty.call(t,r[n])||!P(e[r[n]],t[r[n]]))return!1;return!0}let C=["reactReduxForwardedRef"],A=()=>{throw Error("uSES not initialized!")},T=[null,null];function R(e,t){return e===t}var I=function(e,t,r,{pure:n,areStatesEqual:i=R,areOwnPropsEqual:o=O,areStatePropsEqual:a=O,areMergedPropsEqual:s=O,forwardRef:l=!1,context:u=f}={}){let h=e?"function"==typeof e?x(e,"mapStateToProps"):w(e,"mapStateToProps"):g(()=>({})),b=t&&"object"==typeof t?g(e=>(function(e,t){let r={};for(let n in e){let i=e[n];"function"==typeof i&&(r[n]=(...e)=>t(i(...e)))}return r})(t,e)):t?"function"==typeof t?x(t,"mapDispatchToProps"):w(t,"mapDispatchToProps"):g(e=>({dispatch:e})),E=r?"function"==typeof r?function(e,{displayName:t,areMergedPropsEqual:n}){let i,o=!1;return function(e,t,a){let s=r(e,t,a);return o?n(s,i)||(i=s):(o=!0,i=s),i}}:w(r,"mergeProps"):()=>S,P=!!e;return e=>{let t=e.displayName||e.name||"Component",r=`Connect(${t})`,n={shouldHandleStateChanges:P,displayName:r,wrappedComponentName:t,WrappedComponent:e,initMapStateToProps:h,initMapDispatchToProps:b,initMergeProps:E,areStatesEqual:i,areStatePropsEqual:a,areOwnPropsEqual:o,areMergedPropsEqual:s};function f(t){var r;let i;let[o,a,s]=c.useMemo(()=>{let{reactReduxForwardedRef:e}=t,r=p(t,C);return[t.context,e,r]},[t]),l=c.useMemo(()=>o&&o.Consumer&&(0,v.isContextConsumer)(c.createElement(o.Consumer,null))?o:u,[o,u]),f=c.useContext(l),h=!!t.store&&!!t.store.getState&&!!t.store.dispatch,m=!!f&&!!f.store,g=h?t.store:f.store,b=m?f.getServerState:g.getState,x=c.useMemo(()=>(function(e,t){let{initMapStateToProps:r,initMapDispatchToProps:n,initMergeProps:i}=t,o=p(t,y),a=r(e,o);return function(e,t,r,n,{areStatesEqual:i,areOwnPropsEqual:o,areStatePropsEqual:a}){let s,c,l,u,f,d=!1;return function(p,h){return d?function(d,p){let h=!o(p,c),m=!i(d,s,p,c);return(s=d,c=p,h&&m)?(l=e(s,c),t.dependsOnOwnProps&&(u=t(n,c)),f=r(l,u,c)):h?(e.dependsOnOwnProps&&(l=e(s,c)),t.dependsOnOwnProps&&(u=t(n,c)),f=r(l,u,c)):m?function(){let t=e(s,c),n=!a(t,l);return l=t,n&&(f=r(l,u,c)),f}():f}(p,h):(l=e(s=p,c=h),u=t(n,c),f=r(l,u,c),d=!0,f)}}(a,n(e,o),i(e,o),e,o)})(g.dispatch,n),[g]),[w,S]=c.useMemo(()=>{if(!P)return T;let e=_(g,h?void 0:f.subscription),t=e.notifyNestedSubs.bind(e);return[e,t]},[g,h,f]),E=c.useMemo(()=>h?f:(0,d.Z)({},f,{subscription:w}),[h,f,w]),O=c.useRef(),R=c.useRef(s),I=c.useRef(),D=c.useRef(!1);c.useRef(!1);let V=c.useRef(!1),k=c.useRef();M(()=>(V.current=!0,()=>{V.current=!1}),[]);let z=c.useMemo(()=>()=>I.current&&s===R.current?I.current:x(g.getState(),s),[g,s]),L=c.useMemo(()=>e=>w?function(e,t,r,n,i,o,a,s,c,l,u){if(!e)return()=>{};let f=!1,d=null,p=()=>{let e,r;if(f||!s.current)return;let p=t.getState();try{e=n(p,i.current)}catch(e){r=e,d=e}r||(d=null),e===o.current?a.current||l():(o.current=e,c.current=e,a.current=!0,u())};return r.onStateChange=p,r.trySubscribe(),p(),()=>{if(f=!0,r.tryUnsubscribe(),r.onStateChange=null,d)throw d}}(P,g,w,x,R,O,D,V,I,S,e):()=>{},[w]);r=[R,O,D,s,I,S],M(()=>(function(e,t,r,n,i,o){e.current=n,r.current=!1,i.current&&(i.current=null,o())})(...r),void 0);try{i=A(L,z,b?()=>x(b(),s):z)}catch(e){throw k.current&&(e.message+=`
The error may be correlated with this previous error:
${k.current.stack}

`),e}M(()=>{k.current=void 0,I.current=void 0,O.current=i});let j=c.useMemo(()=>c.createElement(e,(0,d.Z)({},i,{ref:a})),[a,e,i]);return c.useMemo(()=>P?c.createElement(l.Provider,{value:E},j):j,[l,j,E])}let g=c.memo(f);if(g.WrappedComponent=e,g.displayName=f.displayName=r,l){let t=c.forwardRef(function(e,t){return c.createElement(g,(0,d.Z)({},e,{reactReduxForwardedRef:t}))});return t.displayName=r,t.WrappedComponent=e,m()(t,e)}return m()(g,e)}},D=function({store:e,context:t,children:r,serverState:n,stabilityCheck:i="once",noopCheck:o="once"}){let a=c.useMemo(()=>{let t=_(e);return{store:e,subscription:t,getServerState:n?()=>n:void 0,stabilityCheck:i,noopCheck:o}},[e,n,i,o]),s=c.useMemo(()=>e.getState(),[e]);return M(()=>{let{subscription:t}=a;return t.onStateChange=t.notifyNestedSubs,t.trySubscribe(),s!==e.getState()&&t.notifyNestedSubs(),()=>{t.tryUnsubscribe(),t.onStateChange=void 0}},[a,s]),c.createElement((t||f).Provider,{value:a},r)};i.useSyncExternalStoreWithSelector,A=n.useSyncExternalStore,a=o.unstable_batchedUpdates},1043:function(e,t){"use strict";var r=Symbol.for("react.element"),n=Symbol.for("react.portal"),i=Symbol.for("react.fragment"),o=Symbol.for("react.strict_mode"),a=Symbol.for("react.profiler"),s=Symbol.for("react.provider"),c=Symbol.for("react.context"),l=Symbol.for("react.server_context"),u=Symbol.for("react.forward_ref"),f=Symbol.for("react.suspense"),d=Symbol.for("react.suspense_list"),p=Symbol.for("react.memo"),h=Symbol.for("react.lazy");Symbol.for("react.offscreen"),Symbol.for("react.module.reference"),t.isContextConsumer=function(e){return function(e){if("object"==typeof e&&null!==e){var t=e.$$typeof;switch(t){case r:switch(e=e.type){case i:case a:case o:case f:case d:return e;default:switch(e=e&&e.$$typeof){case l:case c:case u:case h:case p:case s:return e;default:return t}}case n:return t}}}(e)===c}},3446:function(e,t,r){"use strict";e.exports=r(1043)},85:function(e,t,r){"use strict";function n(e){return(n="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(e){return typeof e}:function(e){return e&&"function"==typeof Symbol&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e})(e)}function i(e,t){var r=Object.keys(e);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(e);t&&(n=n.filter(function(t){return Object.getOwnPropertyDescriptor(e,t).enumerable})),r.push.apply(r,n)}return r}function o(e){for(var t=1;t<arguments.length;t++){var r=null!=arguments[t]?arguments[t]:{};t%2?i(Object(r),!0).forEach(function(t){!function(e,t,r){var i;i=function(e,t){if("object"!=n(e)||!e)return e;var r=e[Symbol.toPrimitive];if(void 0!==r){var i=r.call(e,t||"default");if("object"!=n(i))return i;throw TypeError("@@toPrimitive must return a primitive value.")}return("string"===t?String:Number)(e)}(t,"string"),(t="symbol"==n(i)?i:i+"")in e?Object.defineProperty(e,t,{value:r,enumerable:!0,configurable:!0,writable:!0}):e[t]=r}(e,t,r[t])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(r)):i(Object(r)).forEach(function(t){Object.defineProperty(e,t,Object.getOwnPropertyDescriptor(r,t))})}return e}function a(e){return"Minified Redux error #"+e+"; visit https://redux.js.org/Errors?code="+e+" for the full message or use the non-minified dev environment for full errors. "}r.d(t,{md:function(){return h},DE:function(){return d},qC:function(){return p},MT:function(){return u}});var s="function"==typeof Symbol&&Symbol.observable||"@@observable",c=function(){return Math.random().toString(36).substring(7).split("").join(".")},l={INIT:"@@redux/INIT"+c(),REPLACE:"@@redux/REPLACE"+c(),PROBE_UNKNOWN_ACTION:function(){return"@@redux/PROBE_UNKNOWN_ACTION"+c()}};function u(e,t,r){if("function"==typeof t&&"function"==typeof r||"function"==typeof r&&"function"==typeof arguments[3])throw Error(a(0));if("function"==typeof t&&void 0===r&&(r=t,t=void 0),void 0!==r){if("function"!=typeof r)throw Error(a(1));return r(u)(e,t)}if("function"!=typeof e)throw Error(a(2));var n,i=e,o=t,c=[],f=c,d=!1;function p(){f===c&&(f=c.slice())}function h(){if(d)throw Error(a(3));return o}function m(e){if("function"!=typeof e)throw Error(a(4));if(d)throw Error(a(5));var t=!0;return p(),f.push(e),function(){if(t){if(d)throw Error(a(6));t=!1,p();var r=f.indexOf(e);f.splice(r,1),c=null}}}function v(e){if(!function(e){if("object"!=typeof e||null===e)return!1;for(var t=e;null!==Object.getPrototypeOf(t);)t=Object.getPrototypeOf(t);return Object.getPrototypeOf(e)===t}(e))throw Error(a(7));if(void 0===e.type)throw Error(a(8));if(d)throw Error(a(9));try{d=!0,o=i(o,e)}finally{d=!1}for(var t=c=f,r=0;r<t.length;r++)(0,t[r])();return e}return v({type:l.INIT}),(n={dispatch:v,subscribe:m,getState:h,replaceReducer:function(e){if("function"!=typeof e)throw Error(a(10));i=e,v({type:l.REPLACE})}})[s]=function(){var e;return(e={subscribe:function(e){if("object"!=typeof e||null===e)throw Error(a(11));function t(){e.next&&e.next(h())}return t(),{unsubscribe:m(t)}}})[s]=function(){return this},e},n}function f(e,t){return function(){return t(e.apply(this,arguments))}}function d(e,t){if("function"==typeof e)return f(e,t);if("object"!=typeof e||null===e)throw Error(a(16));var r={};for(var n in e){var i=e[n];"function"==typeof i&&(r[n]=f(i,t))}return r}function p(){for(var e=arguments.length,t=Array(e),r=0;r<e;r++)t[r]=arguments[r];return 0===t.length?function(e){return e}:1===t.length?t[0]:t.reduce(function(e,t){return function(){return e(t.apply(void 0,arguments))}})}function h(){for(var e=arguments.length,t=Array(e),r=0;r<e;r++)t[r]=arguments[r];return function(e){return function(){var r=e.apply(void 0,arguments),n=function(){throw Error(a(15))},i={getState:r.getState,dispatch:function(){return n.apply(void 0,arguments)}},s=t.map(function(e){return e(i)});return n=p.apply(void 0,s)(r.dispatch),o(o({},r),{},{dispatch:n})}}}},343:function(e,t,r){"use strict";r.d(t,{I4:function(){return a},Ye:function(){return o}});var n=r(2265);function i(e,t){var r=(0,n.useState)(function(){return{inputs:t,result:e()}})[0],i=(0,n.useRef)(!0),o=(0,n.useRef)(r),a=i.current||t&&o.current.inputs&&function(e,t){if(e.length!==t.length)return!1;for(var r=0;r<e.length;r++)if(e[r]!==t[r])return!1;return!0}(t,o.current.inputs)?o.current:{inputs:t,result:e()};return(0,n.useEffect)(function(){i.current=!1,o.current=a},[a]),a.result}var o=i,a=function(e,t){return i(function(){return e},t)}},34:function(e,t,r){"use strict";var n=r(2265),i="function"==typeof Object.is?Object.is:function(e,t){return e===t&&(0!==e||1/e==1/t)||e!=e&&t!=t},o=n.useState,a=n.useEffect,s=n.useLayoutEffect,c=n.useDebugValue;function l(e){var t=e.getSnapshot;e=e.value;try{var r=t();return!i(e,r)}catch(e){return!0}}var u="undefined"==typeof window||void 0===window.document||void 0===window.document.createElement?function(e,t){return t()}:function(e,t){var r=t(),n=o({inst:{value:r,getSnapshot:t}}),i=n[0].inst,u=n[1];return s(function(){i.value=r,i.getSnapshot=t,l(i)&&u({inst:i})},[e,r,t]),a(function(){return l(i)&&u({inst:i}),e(function(){l(i)&&u({inst:i})})},[e]),c(r),r};t.useSyncExternalStore=void 0!==n.useSyncExternalStore?n.useSyncExternalStore:u},3044:function(e,t,r){"use strict";var n=r(2265),i=r(2558),o="function"==typeof Object.is?Object.is:function(e,t){return e===t&&(0!==e||1/e==1/t)||e!=e&&t!=t},a=i.useSyncExternalStore,s=n.useRef,c=n.useEffect,l=n.useMemo,u=n.useDebugValue;t.useSyncExternalStoreWithSelector=function(e,t,r,n,i){var f=s(null);if(null===f.current){var d={hasValue:!1,value:null};f.current=d}else d=f.current;var p=a(e,(f=l(function(){function e(e){if(!c){if(c=!0,a=e,e=n(e),void 0!==i&&d.hasValue){var t=d.value;if(i(t,e))return s=t}return s=e}if(t=s,o(a,e))return t;var r=n(e);return void 0!==i&&i(t,r)?t:(a=e,s=r)}var a,s,c=!1,l=void 0===r?null:r;return[function(){return e(t())},null===l?void 0:function(){return e(l())}]},[t,r,n,i]))[0],f[1]);return c(function(){d.hasValue=!0,d.value=p},[p]),u(p),p}},2558:function(e,t,r){"use strict";e.exports=r(34)},5195:function(e,t,r){"use strict";e.exports=r(3044)},1817:function(e,t,r){"use strict";var n=r(2265);let i=n.forwardRef(function(e,t){let{title:r,titleId:i,...o}=e;return n.createElement("svg",Object.assign({xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",fill:"currentColor","aria-hidden":"true","data-slot":"icon",ref:t,"aria-labelledby":i},o),r?n.createElement("title",{id:i},r):null,n.createElement("path",{fillRule:"evenodd",d:"M11.47 2.47a.75.75 0 0 1 1.06 0l4.5 4.5a.75.75 0 0 1-1.06 1.06l-3.22-3.22V16.5a.75.75 0 0 1-1.5 0V4.81L8.03 8.03a.75.75 0 0 1-1.06-1.06l4.5-4.5ZM3 15.75a.75.75 0 0 1 .75.75v2.25a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5V16.5a.75.75 0 0 1 1.5 0v2.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V16.5a.75.75 0 0 1 .75-.75Z",clipRule:"evenodd"}))});t.Z=i}}]);