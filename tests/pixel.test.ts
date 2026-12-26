import { expect, it } from 'vitest'
import { resolution } from '../src/render/pixel'

it('uses integer zoom and never crops the last physical pixels', () => {
  expect(resolution(360, 640, 2)).toEqual({ width: 360, height: 640, scale: 2 })
  expect(resolution(393, 852.3, 3)).toEqual({ width: 393, height: 853, scale: 3 })
  expect(resolution(160, 300, 1).scale).toBe(1)
})

it('preserves the pixel scale when turning a phone or tablet',()=>{
  for(const [w,h,dpr] of [[360,640,2],[390,844,3],[430,932,3],[768,1024,2]]){
    const {width,height,scale}=resolution(w,h,dpr)
    expect(resolution(h,w,dpr)).toEqual({width:height,height:width,scale})
  }
})
