# Cuts the take into its versions, with captions and sound. python3 tools/promo/cut.py <dir> [wide:20s ...]
import subprocess,sys,os
S=sys.argv[1]+'/'; os.makedirs(S+'out',exist_ok=True); FPS=30
# name: list of (from, to, hold, [(caption, from, to) in the seconds of the take])
CUTS={
 '20s':[(0,20,0.6,[('direct',.15,2.4),('watch',3.3,4.65),('still',5.2,7.5),('verystill',11.5,13.9),('gone',16.75,17.75),('title',17.85,99)])],
 '10s':[(9.6,15,0,[('job',9.7,11.6),('verystill',11.9,13.9)]),(15,17.45,0,[('gone',16.5,99)]),(17.85,20,0.2,[('title',0,99)])],
 '06s':[(11.7,16.15,0,[('job',11.7,13.9)]),(18.1,20,0,[('title',0,99)])],
 'nobee':[(0.1,2.5,0,[('direct',.15,2.4)]),(2.7,7.5,0,[('watch',3.3,4.65),('still',5.2,7.4)]),(7.6,8.6,0.6,[]),(17.9,20,0.4,[('title',0,99)])],
}
def cut(shape,name):
    segs=CUTS[name]; inp=[]; f=[]; n=0; lab=''
    for i,(a,b,hold,caps) in enumerate(segs):
        fa,fb=round(a*FPS),round(b*FPS); inp+=['-framerate',str(FPS),'-start_number',str(fa),'-t',f'{(fb-fa)/FPS:.4f}','-i',f'{S}{shape}/f%04d.jpg']; v=n; n+=1; cur=f'[v{i}_]'
        f.append(f'[{v}:v]format=yuv444p,setpts=PTS-STARTPTS'+(f',tpad=stop_mode=clone:stop_duration={hold}' if hold else '')+cur)
        for j,(c,x,y) in enumerate(caps):
            inp+=['-loop','1','-framerate',str(FPS),'-t','30','-i',f'{S}caps/{shape}_{c}.png']; x0,x1=max(0,x-a),min(y-a,fb/FPS-a+hold+1); nxt=f'[v{i}_{j}]'
            f.append(f'[{n}:v]format=rgba,fade=in:st={x0:.3f}:d=0.1:alpha=1,fade=out:st={x1-0.1:.3f}:d=0.1:alpha=1[c{i}_{j}]'); f.append(f"{cur}[c{i}_{j}]overlay=0:0:shortest=0:eof_action=pass:enable='between(t,{x0:.3f},{x1:.3f})'{nxt}"); cur=nxt; n+=1
        d=(fb-fa)/FPS+hold; f.append(f'{cur}trim=duration={d:.4f},setpts=PTS-STARTPTS[V{i}]'); f.append(f'[A]atrim={a}:{a+d:.4f},asetpts=PTS-STARTPTS,apad=whole_dur={d:.4f},afade=in:d=0.02,afade=out:st={d-(0.7 if i==len(segs)-1 else 0.03):.3f}:d={0.7 if i==len(segs)-1 else 0.03}[S{i}]'.replace('[A]',f'[A{i}]')); lab+=f'[V{i}][S{i}]'
    inp+=['-i',S+'s.wav']; f.append(f'[{n}:a]volume=1.5,asplit={len(segs)}'+''.join(f'[A{i}]' for i in range(len(segs)))); f.append(f'{lab}concat=n={len(segs)}:v=1:a=1[v][a]'); out=f'{S}out/glorious-{name}-{shape}.mp4'
    subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[v]','-map','[a]','-r','30','-c:v','libx264','-preset','medium','-crf','22','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True)
    print(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size','-of','csv=p=0',out],capture_output=True,text=True).stdout.strip(),out)
if __name__=='__main__':
    for a in sys.argv[2:] or [f'{s}:{n}' for s in ('wide','tall') for n in CUTS]: cut(*a.split(':'))
