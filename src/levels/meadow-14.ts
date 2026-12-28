import { bank,pos,route,target } from './types'

export const moon=route({
  id:'meadow-14',number:14,journey:'moon',clouds:[],buds:[],
  checkpoints:[pos(0),pos(11.55),pos(23.7),pos(32.5,-1.1,.8),pos(38.6),pos(53.25,0,1.1)],
  lands:[
    bank(-2.3,4.55,4.8),bank(10.2,15.8,5.8),target(20.45,-5.45,2.82),
    bank(22.4,27.9,5.8),{...target(32.5,-1.1,3.34),y:.8},
    bank(37.3,41.7,4.8),bank(48.7,54.2,5.8,1.1),bank(59.8,64.6,4.8,1.1)
  ],
  secret:pos(20.45,-5.45),flower:pos(20.45,-5.45),exitPoint:pos(62,0,1.1)
})

// A strip is piecewise linear in world X. Each control point specifies the
// centre of the solid receiver in X,Z,Y order. Rendering samples the very
// same sections as the floor test, including the rising and falling arcs.
export const projections=[
  {half:1.32,path:[pos(4.43),pos(10.32)]},
  {half:1.27,path:[pos(15.66,1.15),pos(17.65,2.32),pos(19.1,2.6),pos(20.55,2.32),pos(22.55,1.15)]},
  {half:1.29,path:[pos(27.8,-.6),pos(29.9,-1.95,.4),pos(31.72,-1.1,.8)]},
  {half:1.29,path:[pos(33.28,-1.1,.8),pos(35.36,.98,.4),pos(37.42,1.1)]},
  {half:1.31,path:[pos(41.56),pos(43.88,-1.18,.42),pos(46.87,.73,.87),pos(48.86,0,1.1)]},
  {half:1.49,path:[pos(54.07,0,1.1),pos(59.96,0,1.1)]},
  {half:1.42,path:[pos(15.66,-1.45),pos(18,-3.83),pos(19.88,-5.45)]}
]
export const balcony=projections.length-1
