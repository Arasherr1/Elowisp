// These functions execute in a blank Chromium page, independent of the game.
// Browser-native PNG decode and encode avoid a new image processing package.
export async function inspect({before,after}){
  const read = async source=>{
    const image = new Image()
    image.src = 'data:image/png;base64,'+source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    return ctx.getImageData(0,0,image.width,image.height)
  }
  const a = await read(before), b = await read(after)
  const {width,height} = a, pixels = width*height
  if(width!==b.width || height!==b.height) throw Error('Capture dimensions differ')
  const map = document.createElement('canvas')
  map.width = width
  map.height = height
  const ctx = map.getContext('2d'), diff = ctx.createImageData(width,height)
  let changed = 0, upper = 0, error = 0
  const light = [0,0], bright = [0,0], variation = [0,0]
  for(let i=0;i<pixels;i++){
    const j = i*4
    let peak = 0
    for(let k=j;k<j+3;k++){
      const delta = Math.abs(a.data[k]-b.data[k])
      peak = Math.max(peak,delta)
      error += delta
    }
    if(peak>=8){
      changed++
      if(i<pixels/2) upper++
    }
    for(let k=0;k<2;k++){
      const data = k===0?a.data:b.data
      const value = (54*data[j]+183*data[j+1]+19*data[j+2])/256
      light[k] += value
      variation[k] += value**2
      if(value>=216) bright[k]++
    }
    // Warm pixels flag changes. Retain a dim silhouette for spatial context.
    const muted = b.data[j+1]*.27
    diff.data[j] = peak>=8?Math.min(255,80+peak*3):muted
    diff.data[j+1] = peak>=8?Math.min(245,28+peak*2):muted
    diff.data[j+2] = peak>=8?27:muted+10
    diff.data[j+3] = 255
  }
  return {
    width,height,pixels,changed,upper,meanAbsoluteError:error/(3*pixels),
    light:light.map((sum,i)=>({
      mean:sum/pixels,deviation:Math.sqrt(Math.max(0,variation[i]/pixels-(sum/pixels)**2)),
      brightPixels:bright[i]
    })),
    mask:map.toDataURL('image/png').split(',')[1]
  }
}

export async function sheet(pairs){
  const canvas = document.createElement('canvas')
  canvas.width = 1144
  canvas.height = 1008
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#09111f'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.imageSmoothingEnabled=false
  function label(x,y,size,text,color='#ffefd5'){
    ctx.fillStyle=color
    ctx.font=size+'px sans-serif'
    ctx.fillText(text,x,y)
  }
  label(24,34,24,'Elowisp   /   Luminous Caverns')
  label(842,32,14,'GATE 12    ·    STONE 2    ·    HIGH','#83e7dc')
  for(const [index,name] of ['Before','After','Change map'].entries()){
    const x = 20+372*index
    label(x,69,16,name)
    for(const [i,pair] of pairs.entries()){
      const img = new Image()
      img.src = 'data:image/png;base64,'+pair[index]
      await img.decode()
      ctx.drawImage(img,x,i===0?82:736,360,i===0?640:203)
    }
  }
  label(20,968,15,'Warm pixels mark a change of at least 8 in any RGB channel. Review the full-size PNGs for detail.','#a8c6da')
  label(20,990,13,'Chromium  /  SwiftShader requested    ·    Matched inputs and simulation steps    ·    Portrait and landscape','#84a4bb')
  const small = document.createElement('canvas')
  const mini = small.getContext('2d')
  for(const width of [720,580,440,320,240]){
    small.width = width
    small.height = Math.round(width*948/768)
    mini.drawImage(canvas,0,0,768,948,0,0,small.width,small.height)
    for(const quality of [.84,.72,.56,.4]){
      const jpeg = small.toDataURL('image/jpeg',quality).split(',')[1]
      if(jpeg.length<=52_000) return {jpeg,png:canvas.toDataURL().split(',')[1]}
    }
  }
  throw Error('Preview size limit exceeded')
}
