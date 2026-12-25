# blender -b -P blender_render.py -- --frames 0-99 [--samples 48] [--engine cycles|eevee] [--scale 100] [--out out/r]
# Rebuilds the exported scene (out/x) with real materials and lights, then renders it.
import bpy,json,sys,os,numpy as np,argparse,time
from mathutils import Matrix
ap=argparse.ArgumentParser();ap.add_argument('--frames',default='0-0');ap.add_argument('--samples',type=int,default=48);ap.add_argument('--engine',default='cycles');ap.add_argument('--scale',type=int,default=100);ap.add_argument('--out',default='out/r');ap.add_argument('--blend');a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
ROOT=os.path.dirname(os.path.abspath(__file__));X=ROOT+'/out/x/';os.makedirs(os.path.join(ROOT,a.out),exist_ok=True)
FR=[]
for part in a.frames.split(','):
    p=[int(v) for v in part.split('-')];FR+=range(p[0],p[-1]+1)
SC=json.load(open(X+'scene.json'));B=np.fromfile(X+'geo.bin',np.uint8)
def arr(r,t): return np.frombuffer(B,t,r[1],r[0]).copy()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection
# ---------- frames
NM=len([e for e in SC['ents'] if e['morph']>=0]);need=sorted({g for f in FR for g in(f-1,f,f+1) if g>=0});FD={}
mvn={e['morph']:SC['geos'][e['g']]['p'][1] for e in SC['ents'] if e['morph']>=0}
for f in need:
    p=X+f'f/{f}.bin'
    if not os.path.exists(p): continue
    d=np.fromfile(p,np.float32);n=int(d[0]);h=d[:23+NM];o=23+NM;ids=d[o:o+n].astype(int);o+=n;D=d[o:o+n*22].reshape(n,22);o+=n*22;mo={};D=D.copy();D[(np.abs(D[:,16]-1.8)<.02)&np.array([SC['mats'][SC['ents'][k]['m'][0]]['hex']=='#ffc220' for k in ids],bool),16]=.85   # candle flames stay yellow
    for i in range(NM):
        if h[23+i]>0: mo[i]=d[o:o+mvn[i]].reshape(-1,3);o+=mvn[i]
    FD[f]=dict(h=h,row={k:j for j,k in enumerate(ids)},D=D,mo=mo)
used=sorted({k for f in FD.values() for k in f['row']})
# ---------- textures and materials
IM={}
def img(i,cs='sRGB'):
    if i not in IM: IM[i]=bpy.data.images.load(X+f'tex{i}.png')
    return IM[i]
def seq(name):
    im=bpy.data.images.load(X+f'{name}/{min(f for f in need if os.path.exists(X+f"{name}/{f}.png"))}.png');return im
SEQ=[]   # image nodes whose picture changes every frame
def mk(i,vcol):
    m=SC['mats'][i];M=bpy.data.materials.new(f'm{i}{"v" if vcol else ""}');M.use_nodes=True;t=M.node_tree;N=t.nodes;L=t.links;N.clear();out=N.new('ShaderNodeOutputMaterial');P=N.new('ShaderNodeBsdfPrincipled');k=m['k'];hx=m['hex']
    def val(v):
        n=N.new('ShaderNodeValue');n.outputs[0].default_value=v;return n.outputs[0]
    def at(nm,ty='OBJECT'):
        n=N.new('ShaderNodeAttribute');n.attribute_type=ty;n.attribute_name=nm;return n
    c=N.new('ShaderNodeRGB');c.outputs[0].default_value=(*m['color'],1);c=c.outputs[0]
    def mul(x,y):
        n=N.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type='MULTIPLY';n.inputs[0].default_value=1;L.new(x,n.inputs[6]);L.new(y,n.inputs[7]);return n.outputs[2]
    if vcol: c=mul(c,at('col','GEOMETRY').outputs[0])
    c=mul(c,at('tint').outputs[0])
    tx=None
    if m['map']>=0:
        n=N.new('ShaderNodeTexImage')
        if m['map']==SC['drawing']:
            if any(os.path.exists(X+f'draw/{f}.png') for f in FR): n.image=seq('draw');SEQ.append((n,'draw'))
        else: n.image=img(m['map'])
        uv=N.new('ShaderNodeUVMap');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(*m['rep'],1);L.new(uv.outputs[0],mp.inputs[0]);cb=N.new('ShaderNodeCombineXYZ');L.new(at('offx').outputs[2],cb.inputs[0]);L.new(cb.outputs[0],mp.inputs['Location']);L.new(mp.outputs[0],n.inputs[0]);tx=n.outputs[0]
        c=mul(c,tx)
    sh=P.outputs[0]
    if m['basic']:
        e=N.new('ShaderNodeEmission');L.new(c,e.inputs[0]);e.inputs[1].default_value=4 if m['add'] else 1;sh=e.outputs[0]
        if m['add']:
            tb=N.new('ShaderNodeBsdfTransparent');ad=N.new('ShaderNodeAddShader');L.new(sh,ad.inputs[0]);L.new(tb.outputs[0],ad.inputs[1]);sh=ad.outputs[0]
    else:
        rgh=m['rough'];P.inputs['Metallic'].default_value=1 if m['metal']>.5 else m['metal'];P.inputs['Coat Weight'].default_value=m['coat'];P.inputs['Coat Roughness'].default_value=.06 if m['coat']>=.9 else .18
        geo_=N.new('ShaderNodeTexCoord').outputs['Object']
        def noise(sc_,det=3,vec=None,rough=.6):
            n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc_;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rough;L.new(vec or geo_,n.inputs['Vector']);return n.outputs[0]
        def bump(h,s,d=.02):
            b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=s;b.inputs['Distance'].default_value=d;L.new(h,b.inputs['Height']);L.new(b.outputs[0],P.inputs['Normal'])
        def stretch(x,y,z):
            q=N.new('ShaderNodeMapping');q.inputs['Scale'].default_value=(x,y,z);L.new(geo_,q.inputs[0]);return q.outputs[0]
        def shade(f,lo,hi):   # vary the base colour a little
            nonlocal c
            r=N.new('ShaderNodeMapRange');r.inputs['To Min'].default_value=lo;r.inputs['To Max'].default_value=hi;r.inputs['From Min'].default_value=.3;r.inputs['From Max'].default_value=.7;L.new(f,r.inputs[0]);cc=N.new('ShaderNodeCombineColor');[L.new(r.outputs[0],cc.inputs[j]) for j in range(3)];c=mul(c,cc.outputs[0])
        def sss(w,rad,s):
            P.inputs['Subsurface Weight'].default_value=w;P.inputs['Subsurface Radius'].default_value=rad;P.inputs['Subsurface Scale'].default_value=s
        if k=='skin': sss(.35,(1,.35,.18),.06);rgh=.42;P.inputs['Coat Weight'].default_value=0;P.inputs['Specular IOR Level'].default_value=.28
        elif k=='hair': rgh=.5;f=noise(9,4,stretch(9,1.2,9));bump(f,.55,.03);shade(f,.55,1.7);P.inputs['Coat Weight'].default_value=0;P.inputs['Specular IOR Level'].default_value=.25
        elif k=='cloth':
            rgh=.92;P.inputs['Coat Weight'].default_value=0;P.inputs['Sheen Weight'].default_value=.45;P.inputs['Sheen Roughness'].default_value=.45;w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=16;w.inputs['Distortion'].default_value=1.2;w.inputs['Detail'].default_value=2;L.new(geo_,w.inputs[0]);w2=N.new('ShaderNodeTexWave');w2.bands_direction='Y';w2.inputs['Scale'].default_value=16;w2.inputs['Distortion'].default_value=1.2;L.new(geo_,w2.inputs[0]);ad=N.new('ShaderNodeMath');L.new(w.outputs[1],ad.inputs[0]);L.new(w2.outputs[1],ad.inputs[1]);bump(ad.outputs[0],.35,.012);shade(noise(2.5),.88,1.1)
        elif hx in('#cf9a62',): rgh=.85;f=noise(5,6,stretch(1,14,1));shade(f,.82,1.12);bump(noise(60,3),.25,.004);P.inputs['Coat Weight'].default_value=0
        elif hx in('#c98d55','#7a4a2a'): rgh=.45;f=noise(3,8,stretch(1.2,9,9),.7);shade(f,.55,1.25);bump(f,.2,.01)
        elif hx=='#8fd0ff': P.inputs['Transmission Weight'].default_value=.35;P.inputs['IOR'].default_value=1.33;rgh=.02;P.inputs['Emission Color'].default_value=(.45,.8,1,1);P.inputs['Emission Strength'].default_value=.45
        elif hx=='#2f8fea': rgh=.03;f=noise(2.2,3);bump(f,.12,.05)
        elif hx=='#fffaf0': sss(.4,(1,.8,.6),.12);rgh=.6;bump(noise(14,4),.3,.02)
        elif m['metal']>.5: rgh=.16 if m['rough']<.3 else m['rough']
        elif m['coat']>=.9: rgh=.22;bump(noise(1.6,2),.02,.05)
        else: shade(noise(1.3,3),.95,1.04);bump(noise(90,2),.05,.003)
        if hx=='#ffc220' and k=='' and m['coat']>=.9: sss(.12,(1,.6,.1),.15)
        P.inputs['Roughness'].default_value=rgh;L.new(c,P.inputs['Base Color'])
        if max(m['em'])>0:
            ec=N.new('ShaderNodeRGB');ec.outputs[0].default_value=(*m['em'],1);ec=ec.outputs[0]
            if m['emap']>=0:
                n=N.new('ShaderNodeTexImage');n.image=img(m['emap']);ec=mul(ec,n.outputs[0])
            L.new(ec,P.inputs['Emission Color']);L.new(at('em').outputs[2],P.inputs['Emission Strength'])
    if m['tr']:
        tb=N.new('ShaderNodeBsdfTransparent');mx=N.new('ShaderNodeMixShader');L.new(at('op').outputs[2],mx.inputs[0]);L.new(tb.outputs[0],mx.inputs[1]);L.new(sh,mx.inputs[2]);sh=mx.outputs[0]
    L.new(sh,out.inputs[0]);return M
MC={}
def mt(i,v):
    if (i,v) not in MC: MC[(i,v)]=mk(i,v)
    return MC[(i,v)]
# ---------- shapes
GC={}
def mesh(gid,ms,uniq=None):
    key=(gid,tuple(ms),uniq)
    if key in GC: return GC[key]
    g=SC['geos'][gid];p=arr(g['p'],np.float32).reshape(-1,3);ix=arr(g['i'],np.uint32).astype(np.int32).reshape(-1,3);me=bpy.data.meshes.new(f'g{gid}');me.vertices.add(len(p));me.vertices.foreach_set('co',p.ravel());me.loops.add(ix.size);me.loops.foreach_set('vertex_index',ix.ravel());me.polygons.add(len(ix));me.polygons.foreach_set('loop_start',np.arange(0,ix.size,3,dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(ix),bool))
    if 'u' in g: me.uv_layers.new(name='UVMap').data.foreach_set('uv',arr(g['u'],np.float32).reshape(-1,2)[ix.ravel()].ravel())
    if 'c' in g:
        c=arr(g['c'],np.float32).reshape(-1,3);me.color_attributes.new('col','FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
    for i in ms: me.materials.append(mt(i,'c' in g))
    if 'g' in g and len(ms)>1:
        mi=np.zeros(len(ix),np.int32)
        for q in g['g']: mi[q['start']//3:(q['start']+q['count'])//3]=q['materialIndex']
        me.polygons.foreach_set('material_index',mi)
    me.update();me.validate()
    if 'n' in g and uniq is None and len(me.vertices)==len(p): me.normals_split_custom_set_from_vertices(arr(g['n'],np.float32).reshape(-1,3).tolist())
    GC[key]=me;return me
C=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]],float)
def fcv(o,path,idx,fr,v,const=False):
    ad=o.animation_data or o.animation_data_create()
    if not ad.action:
        ad.action=bpy.data.actions.new('a');s=ad.action.slots.new(o.id_type,o.name);ad.action_slot=s;ad.action.layers.new('l').strips.new(type='KEYFRAME')
    f=ad.action.layers[0].strips[0].channelbag(ad.action_slot,ensure=True).fcurves.new(path,index=idx);f.keyframe_points.add(len(fr));f.keyframe_points.foreach_set('co',np.c_[fr,v].astype(np.float32).ravel());f.keyframe_points.foreach_set('interpolation',np.full(len(fr),0 if const else 1,np.int32));f.update()
def trs(M):   # n x 4 x 4 column-major arrays to place, turn, size
    M=C@M;sc_=np.linalg.norm(M[:,:3,:3],axis=1);sc_=np.maximum(sc_,1e-5);R=M[:,:3,:3]/sc_[:,None,:];neg=np.linalg.det(R)<0;q=[]
    for r in R: q.append(Matrix(r.tolist()).to_quaternion())
    for i in range(1,len(q)):
        if q[i].dot(q[i-1])<0: q[i].negate()
    return M[:,:3,3],np.array([list(x) for x in q]),sc_
fl=sorted(FD);FA=np.array(fl)
def anim(o,path,V,fr):
    V=np.atleast_2d(V.T).T
    for i in range(V.shape[1]):
        if len(fr)<2 or np.ptp(V[:,i])<1e-6: continue
        fcv(o,path,i if path[0]!='[' else 0,fr,V[:,i])
objs=0
for k in used:
    e=SC['ents'][k];pf=[f for f in fl if k in FD[f]['row']];D=np.array([FD[f]['D'][FD[f]['row'][k]] for f in pf]);o=bpy.data.objects.new(f'e{k}',mesh(e['g'],e['m'],k if e['morph']>=0 else None));col.objects.link(o);objs+=1;o.rotation_mode='QUATERNION'
    p,q,s=trs(D[:,:16].reshape(-1,4,4).transpose(0,2,1).astype(float));o.location=p[0];o.rotation_quaternion=q[0];o.scale=s[0];anim(o,'location',p,pf);anim(o,'rotation_quaternion',q,pf);anim(o,'scale',s,pf)
    o['em']=float(D[0,16]);o['op']=float(D[0,17]);o['offx']=float(D[0,21]);o['tint']=e['tint'] or [1.,1.,1.]
    m=SC['mats'][e['m'][0]]
    if m['basic'] and np.ptp(D[:,18:21])>1e-4 or (m['basic'] and abs(D[0,18:21]-np.array(m['color'])).max()>1e-3):
        b=np.maximum(np.array(m['color']),1e-3);T_=D[:,18:21]/b;o['tint']=[float(v) for v in T_[0]]
        for i in range(3): fcv(o,'["tint"]',i,pf,T_[:,i])
    for nm,c in(('em',16),('op',17)): anim(o,f'["{nm}"]',D[:,c],pf)
    if np.ptp(D[:,21])>1e-5: fcv(o,'["offx"]',0,pf,np.unwrap(D[:,21],period=1))
    if len(pf)<len(fl):
        hv=[0. if k in FD[f]['row'] else 1. for f in fl];fcv(o,'hide_render',0,fl,hv,True)
    if not e['blur']: o.cycles.use_motion_blur=False
    if m['basic'] or not e['cast']: o.visible_shadow=False
    if e['morph']>=0:   # cloth and paper: points for every frame
        i=e['morph'];n=len(o.data.vertices);path=os.path.join(bpy.app.tempdir,f'm{i}.pc2');cur=next(FD[f]['mo'][i] for f in fl if i in FD[f]['mo']);out=[]
        for f in range(fl[0],fl[-1]+1):
            if f in FD and i in FD[f]['mo']: cur=FD[f]['mo'][i]
            out.append(cur)
        import struct
        with open(path,'wb') as h: h.write(struct.pack('<12siiffi',b'POINTCACHE2\0',1,n,float(fl[0]),1.0,len(out)));h.write(np.array(out,np.float32).tobytes())
        c=o.modifiers.new('c','MESH_CACHE');c.cache_format='PC2';c.filepath=path;c.frame_start=fl[0];c.forward_axis='POS_Y';c.up_axis='POS_Z';n>300 and setattr(o.modifiers.new('s','SUBSURF'),'render_levels',1)
        if i==0:
            so=o.modifiers.new('t','SOLIDIFY');so.thickness=.035;so.offset=0
# ---------- camera and lights
H=np.array([FD[f]['h'] for f in fl]);cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('cam',cd);col.objects.link(cam);sc.camera=cam;cd.sensor_fit='VERTICAL';cd.angle=np.radians(SC['fov']);cd.clip_end=400;cam.rotation_mode='QUATERNION'
p,q,s=trs(H[:,1:17].reshape(-1,4,4).transpose(0,2,1).astype(float));cam.location=p[0];cam.rotation_quaternion=q[0];anim(cam,'location',p,fl);anim(cam,'rotation_quaternion',q,fl)
lit=H[:,17];SUN,ENV,WARM=2.75,.5,20.
sl=bpy.data.lights.new('s','SUN');so=bpy.data.objects.new('sun',sl);col.objects.link(so);sl.angle=np.radians(14);so.rotation_mode='QUATERNION'
from mathutils import Vector
so.rotation_quaternion=Vector((-.5,-.72,.98)).to_track_quat('Z','Y');sl.color=(.62,.72,1) if H[0,22]>.5 and lit[0]<.5 else (1,.94,.86);sl.energy=SUN*lit[0];anim(sl,'energy',SUN*lit,fl)
w=bpy.data.lights.new('w','POINT');wo=bpy.data.objects.new('warm',w);col.objects.link(wo);wo.visible_glossy=False;w.color=(1,.5,.17);w.shadow_soft_size=.35;w.energy=WARM*H[0,18];anim(w,'energy',WARM*H[:,18],fl);wp=np.c_[H[:,19],-H[:,21],H[:,20]];wo.location=wp[0];anim(wo,'location',wp,fl)
wl=bpy.data.worlds.new('w');sc.world=wl;wl.use_nodes=True;t=wl.node_tree;N=t.nodes;L=t.links;N.clear();bgp=lambda:seq('bg')
def lp(N,L):
    return N.new('ShaderNodeLightPath').outputs['Is Camera Ray']
env=N.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(os.path.join(bpy.utils.system_resource('DATAFILES'),'studiolights/world/studio.exr'));b1=N.new('ShaderNodeBackground');L.new(env.outputs[0],b1.inputs[0]);el=ENV*np.where(lit<.05,.02,.06+.94*lit);b1.inputs[1].default_value=el[0]
if np.ptp(el)>1e-5: fcv(t,'nodes["%s"].inputs[1].default_value'%b1.name,0,fl,el)
im=N.new('ShaderNodeTexImage');im.image=seq('bg');SEQ.append((im,'bg'));tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs['Window'],im.inputs[0]);b2=N.new('ShaderNodeBackground');L.new(im.outputs[0],b2.inputs[0]);mx=N.new('ShaderNodeMixShader');L.new(lp(N,L),mx.inputs[0]);b3=N.new('ShaderNodeBackground');px=np.empty(len(env.image.pixels),np.float32);env.image.pixels.foreach_get(px);b3.inputs[0].default_value=(*px.reshape(-1,env.image.channels)[:,:3].mean(0),1);b3.inputs[1].default_value=el[0]
if np.ptp(el)>1e-5: fcv(t,'nodes["%s"].inputs[1].default_value'%b3.name,0,fl,el)
lq=N.new('ShaderNodeLightPath');ml=N.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=.8;L.new(lq.outputs['Is Diffuse Ray'],ml.inputs[0]);m3=N.new('ShaderNodeMixShader');L.new(ml.outputs[0],m3.inputs[0]);L.new(b1.outputs[0],m3.inputs[1]);L.new(b3.outputs[0],m3.inputs[2]);wl.cycles.sampling_method='NONE';L.new(m3.outputs[0],mx.inputs[1]);L.new(b2.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],N.new('ShaderNodeOutputWorld').inputs[0])
# floor: coloured paper that takes light, shadow and a soft reflection, and melts into the backdrop far away
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,0));fo=bpy.context.object;fm=bpy.data.materials.new('floor');fm.use_nodes=True;t=fm.node_tree;N=t.nodes;L=t.links;N.clear();im=N.new('ShaderNodeTexImage');im.image=seq('bg');SEQ.append((im,'bg'));tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs['Window'],im.inputs[0])
P=N.new('ShaderNodeBsdfPrincipled');P.inputs['Roughness'].default_value=.38;P.inputs['Specular IOR Level'].default_value=.16;g=N.new('ShaderNodeGamma');g.inputs[1].default_value=1;L.new(im.outputs[0],P.inputs['Base Color']);E=N.new('ShaderNodeEmission');L.new(im.outputs[0],E.inputs[0]);sx=N.new('ShaderNodeSeparateXYZ');L.new(N.new('ShaderNodeNewGeometry').outputs['Position'],sx.inputs[0]);mr=N.new('ShaderNodeMapRange');mr.interpolation_type='SMOOTHSTEP';L.new(sx.outputs[1],mr.inputs[0]);mr.inputs[1].default_value=-1;mr.inputs[2].default_value=8;fe=np.where(lit<.9,.45+.35*(.9-lit)/.9,.45);mr.inputs[3].default_value=fe[0];np.ptp(fe)>1e-5 and fcv(t,'nodes["%s"].inputs[3].default_value'%mr.name,0,fl,fe);mr.inputs[4].default_value=1;mx=N.new('ShaderNodeMixShader');L.new(mr.outputs[0],mx.inputs[0]);L.new(P.outputs[0],mx.inputs[1]);L.new(E.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],N.new('ShaderNodeOutputMaterial').inputs[0]);fo.data.materials.append(fm)
# in the dark end part nothing should catch the floor
if len(fl)>1: fcv(fo,'hide_render',0,fl,[1. if f/30>42.3 else 0. for f in fl],True)
else: fo.hide_render=fl[0]/30>42.3
# ---------- render settings
r=sc.render;r.resolution_x=1920;r.resolution_y=1080;r.resolution_percentage=a.scale;r.fps=30;r.use_motion_blur=True;r.motion_blur_shutter=.5;r.image_settings.file_format='PNG';r.image_settings.compression=15;sc.view_settings.view_transform='Khronos PBR Neutral';r.use_persistent_data=True
if a.engine=='cycles':
    r.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices()
    for d in pr.devices: d.use=d.type=='METAL'
    c=sc.cycles;c.device='GPU';c.samples=a.samples;c.use_adaptive_sampling=True;c.adaptive_threshold=.03 if a.samples<100 else .006;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_use_gpu=True;c.denoising_prefilter='FAST' if a.samples<100 else 'ACCURATE';c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=3;c.transmission_bounces=4;c.transparent_max_bounces=8;c.caustics_reflective=c.caustics_refractive=False;c.sample_clamp_indirect=4;c.filter_width=1.3;c.use_light_tree=False
else:
    r.engine='BLENDER_EEVEE';e=sc.eevee;e.taa_render_samples=a.samples;e.use_raytracing=True;e.ray_tracing_options.resolution_scale='1';e.use_shadows=True;r.use_simplify=False
[setattr(n,'extension','EXTEND') for n,d in SEQ if d=='bg']
print('objects',objs,flush=True)
if a.blend: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,a.blend))
for f in FR:
    dst=os.path.join(ROOT,a.out,f'{f:05d}.png')
    if os.path.exists(dst) and os.path.getsize(dst)>1000: continue
    for n,d in SEQ:
        p=X+f'{d}/{f}.png'
        if os.path.exists(p) and n.image.filepath!=p: n.image.filepath=p;n.image.reload()
    t0=time.time();sc.frame_set(f);r.filepath=dst+'.part.png';bpy.ops.render.render(write_still=True);os.replace(dst+'.part.png',dst);print('FRAME',f,round(time.time()-t0,1),flush=True)
