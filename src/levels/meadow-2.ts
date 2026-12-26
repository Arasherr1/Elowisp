import { bank,target,type Level } from './types'

export const wind:Level={
  id:'meadow-2',number:2,
  lands:[bank(-2,6),{...target(8.25,0,1.48),foothold:true},target(14),{...target(16.3),foothold:true},target(21),
    target(26.7),bank(26.7,58),target(42,-1.45)],
  buds:[11.08,12.6,18.2,19.65,23.85,25.4],
  stones:[0,5.6,14,21,27.6,33,43,55],
  clouds:[{x:20,duration:10,spawns:[22,25]}],
  weather:{tail:14,head:21,secretFrom:33,thief:46},
  secret:{x:42,y:0,z:-1.45},flower:{x:41.1,y:0,z:-1.2},
  exit:56.8
}
