#!/usr/bin/env python3
"""Reproducible crop/atlas preparation for the authorized Brotinho V3 pilot."""
from __future__ import annotations
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

EXPECTED_SOURCE_SHA256 = {'idle':'28d2786892ad67d4e14784e570c98a543ac2111bfafe7620fa3ef246c64309e1','comer':'4d762d7f7131ed418e69946ff6bbd9fc58866f212c7035963a7ca6c4b3e3c0a6','walk_direita':'3b38da216fc2d91e4bfcd63b41e65933dba091ff9fa765916b1408d64eb39434','pulo':'ca5e7f178fab13c102247f253fe679f579a4664138927dfce0ee2f81addff6ef'}
OUT = Path(__file__).resolve().parent
ACTIONS = ['idle', 'comer', 'walk_direita', 'pulo']
GRID = (5, 4)
TIMING_MS = 120  # preview cadence only; not a final animation approval
SIZES = (128, 256)

def sha(path: Path) -> str:
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024), b''): h.update(chunk)
    return h.hexdigest()

def source_frame(im: Image.Image, index: int) -> tuple[Image.Image, tuple[int,int,int,int]]:
    row,col=divmod(index, GRID[0])
    x0=round(col*im.width/GRID[0]); x1=round((col+1)*im.width/GRID[0])
    y0=round(row*im.height/GRID[1]); y1=round((row+1)*im.height/GRID[1])
    return im.crop((x0,y0,x1,y1)), (x0,y0,x1,y1)

def core_bbox(im: Image.Image) -> tuple[int,int,int,int]:
    alpha=np.asarray(im.getchannel('A'))
    labels,n=ndimage.label(alpha>=128, structure=np.ones((3,3),dtype=np.uint8))
    if n == 0: raise ValueError('frame has no alpha>=128 content')
    counts=np.bincount(labels.ravel()); counts[0]=0
    core=labels==int(counts.argmax())
    yy,xx=np.where(core)
    return int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)

def transform_cell(cell: Image.Image, size: int, action: str) -> tuple[Image.Image, dict]:
    resized=cell.resize((size,size),Image.Resampling.NEAREST)
    bbox=core_bbox(resized)
    left,top,right,bottom=bbox
    alpha=np.asarray(resized.getchannel('A'))
    visible=alpha>=16
    vy,vx=np.where(visible)
    if not len(vx): raise ValueError('frame has no visible alpha>=16 pixels')
    requested_dx=round(size/2 - (left+right)/2)
    requested_dy=0 if action == 'pulo' else size-8-bottom
    dx=max(-int(vx.min()),min(size-1-int(vx.max()),requested_dx))
    dy=max(-int(vy.min()),min(size-1-int(vy.max()),requested_dy))
    canvas=Image.new('RGBA',(size,size),(0,0,0,0))
    canvas.alpha_composite(resized,(dx,dy))
    out_bbox=canvas.getchannel('A').point(lambda x: 255 if x>16 else 0).getbbox()
    if out_bbox is None: raise ValueError('empty transformed frame')
    l,t,r,b=out_bbox
    if l<0 or t<0 or r>size or b>size: raise ValueError('frame pixels clipped')
    loss=int(visible.sum() - (np.asarray(canvas.getchannel('A'))>=16).sum())
    if loss: raise ValueError(f'visible pixels clipped: {loss}')
    return canvas, {'source_core_bbox':list(bbox),'requested_offset_px':[requested_dx,requested_dy], 'offset_px':[dx,dy], 'alignment_clamped':{'x':dx!=requested_dx,'y':dy!=requested_dy}, 'core_center_after_px':round((left+right)/2+dx,2),'core_bottom_after_px':bottom+dy,'clipped_pixels_alpha_ge_16':loss,'clipped_pixels_alpha_1_to_15':int((alpha>0).sum()-(np.asarray(canvas.getchannel('A'))>0).sum()),'derived_bbox_alpha_gt_16':[l,t,r,b], 'pivot_px':[size//2,size-8]}

def gif_frames(frames: list[Image.Image], matte=(238,238,238)) -> list[Image.Image]:
    # GIF has binary transparency and at most 256 palette entries. Reserve index 0 for
    # fully transparent pixels and quantize visible colors globally to 255 colors.
    rgb_frames=[]
    for frame in frames:
        bg=Image.new('RGBA',frame.size,(*matte,255)); bg.alpha_composite(frame)
        rgb_frames.append(bg.convert('RGB'))
    strip=Image.new('RGB',(frames[0].width,frames[0].height*len(frames)))
    for i,im in enumerate(rgb_frames): strip.paste(im,(0,i*im.height))
    palette=strip.quantize(colors=255,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    pal=palette.getpalette()[:765]
    transparent_palette=[0,0,0]+pal
    out=[]
    for original,rgb in zip(frames,rgb_frames):
        q=rgb.quantize(palette=palette,dither=Image.Dither.NONE)
        arr=np.asarray(q,dtype=np.uint8).copy()+1
        alpha=np.asarray(original.getchannel('A'))
        arr[alpha==0]=0
        p=Image.fromarray(arr,'P')
        p.putpalette(transparent_palette)
        out.append(p)
    return out

def comparison(originals: list[Image.Image], derived: list[Image.Image], path: Path) -> None:
    tile=128; cellw=tile*2; rowh=tile+20
    canvas=Image.new('RGB',(cellw*5,rowh*4),(238,238,238)); d=ImageDraw.Draw(canvas)
    for i,(before,after) in enumerate(zip(originals,derived)):
        row,col=divmod(i,5); x=col*cellw; y=row*rowh
        before=before.resize((tile,tile),Image.Resampling.NEAREST)
        canvas.paste(before.convert('RGB'),(x,y+20),before.getchannel('A'))
        canvas.paste(after.convert('RGB'),(x+tile,y+20),after.getchannel('A'))
        d.text((x+3,y+3),f'{i+1:02d} original',fill=(20,20,20))
        d.text((x+tile+3,y+3),'derivado',fill=(20,20,20))
    canvas.save(path,optimize=True)

def contact(frames: list[Image.Image], bg: tuple[int,int,int], path: Path) -> None:
    tile=frames[0].width
    canvas=Image.new('RGB',(tile*5,tile*4),bg)
    for i,frame in enumerate(frames):
        x=(i%5)*tile; y=(i//5)*tile
        canvas.paste(frame,(x,y),frame)
    canvas.save(path,optimize=True)

def main(source_dir: Path):
    manifest={'format':'slimepet-brotinho-pilot-v1','source_archive':'Sprites Slime Evolução(2).zip','source_archive_bytes':130946966,'source_archive_sha256':'0defc8b5a481c53ff3ef448096c701dd981b46cf05152102ae28e90ec4bf6fe5','source_inventory_commit':'d9ec839886bb2a24056b722ade131ce43c556df6','grid':{'columns':5,'rows':4,'order':'row-major, unchanged from source'},'resampling':'nearest-neighbor; no redraw, palette reduction, blur, or frame interpolation','preview_interval_ms':TIMING_MS,'preview_interval_status':'provisional preview only; final timing not approved','anchor_policy':{'idle_comer_walk_direita':'center largest alpha>=128 connected component horizontally and align its bottom to size-8 px','pulo':'center largest alpha>=128 connected component horizontally; preserve source vertical position to retain jump height and shadow'},'actions':{}}
    for action in ACTIONS:
        src=source_dir/f'{action}.png'
        im=Image.open(src).convert('RGBA')
        if im.size != (1402,1122): raise ValueError(f'{action}: unexpected source size {im.size}')
        source_hash=sha(src)
        if source_hash != EXPECTED_SOURCE_SHA256[action]: raise ValueError(f'{action}: source SHA-256 does not match the approved inventory')
        per_size={size:[] for size in SIZES}
        originals=[]
        frame_details=[]
        for i in range(20):
            cell,rect=source_frame(im,i)
            originals.append(cell.copy())
            if cell.size not in ((280,280),(281,280),(280,281),(281,281)): raise ValueError(f'{action} frame {i+1}: unexpected cell {cell.size}')
            detail={'index':i+1,'source_cell_xyxy':list(rect),'source_cell_size':list(cell.size),'source_sha256':source_hash}
            for size in SIZES:
                f,meta=transform_cell(cell,size,action)
                per_size[size].append(f)
                detail[str(size)]=meta
            frame_details.append(detail)
        action_dir=OUT/action; action_dir.mkdir(exist_ok=True)
        for size,frames in per_size.items():
            atlas=Image.new('RGBA',(size*20,size),(0,0,0,0))
            for i,frame in enumerate(frames): atlas.alpha_composite(frame,(i*size,0))
            p=action_dir/f'{action}_{size}px_atlas.png'; atlas.save(p,optimize=True)
            contact(frames,(238,238,238),action_dir/f'{action}_{size}px_qa_light.png')
            contact(frames,(32,36,44),action_dir/f'{action}_{size}px_qa_dark.png')
            if size==256:
                gif=action_dir/f'{action}_preview.gif'
                pal_frames=gif_frames(frames)
                pal_frames[0].save(gif,save_all=True,append_images=pal_frames[1:],duration=TIMING_MS,loop=0,disposal=2,optimize=False,transparency=0)
        comparison_path=action_dir/f'{action}_128_before_after.png'
        comparison(originals,per_size[128],comparison_path)
        manifest['actions'][action]={'source_file':src.name,'source_size_px':list(im.size),'source_sha256':source_hash,'frame_count':20,'outputs':{},'frames':frame_details}
        for size in SIZES:
            p=action_dir/f'{action}_{size}px_atlas.png'
            manifest['actions'][action]['outputs'][str(size)]={'file':str(p.relative_to(OUT)),'size_px':[size*20,size],'sha256':sha(p),'format':'PNG RGBA','frame_size_px':[size,size]}
        gp=action_dir/f'{action}_preview.gif'
        manifest['actions'][action]['outputs']['comparison']={'file':str(comparison_path.relative_to(OUT)),'size_px':[1280,592],'size_bytes':comparison_path.stat().st_size,'sha256':sha(comparison_path),'contents':'20 source frames vs 20 aligned 128px derivatives, nearest-neighbor'}
        manifest['actions'][action]['outputs']['gif']={'file':str(gp.relative_to(OUT)),'size_bytes':gp.stat().st_size,'sha256':sha(gp),'frame_count':20,'duration_ms_each':TIMING_MS,'palette_colors':255,'transparent_index':0,'partial_alpha_matte':'#eeeeee','preview_only':True}
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('built 4 actions x 20 frames; sizes 128/256; source hashes recorded')
    for action in ACTIONS:
        for size in SIZES:
            p=OUT/action/f'{action}_{size}px_atlas.png'
            check=Image.open(p)
            assert check.size==(size*20,size) and check.mode=='RGBA'
            assert check.n_frames==1
    print('structural checks passed: dimensions, RGBA, 20 frames per atlas, expected output sizes')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir',type=Path,required=True,help='folder containing the four verified original PNG files')
    args=parser.parse_args()
    main(args.source_dir)
