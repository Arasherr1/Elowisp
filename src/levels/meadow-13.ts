import { bank,pos,route } from './types'

// Each pot sits on a permanent sill. Vines split a double jump into two
// ordinary jumps. The rear balcony is reached by turning the bridge into a vine.
export const amber=route({
  id:'meadow-13',number:13,journey:'amber',clouds:[],buds:[],
  checkpoints:[pos(0),pos(6.6,0,1.8),pos(21,0,3.6),pos(29.6,0,1.8),pos(40.6,0,3.6)],
  lands:[
    bank(-2.3,5.8,4.6),bank(5.8,12.2,4.6,1.8),bank(12.2,15.1,4.6,3.6),
    bank(13.45,16.35,1.88,5.4,-3.22),
    bank(20.1,22.8,4.6,3.6),bank(22.8,24.2,4.6,2.7),bank(24.2,32,4.6,1.8),
    bank(37,39.8,4.6,1.8),bank(39.8,47.7,4.6,3.6),
    bank(47.7,50.6,4.6,5.4),bank(55.6,60.1,4.6,5.4)
  ],
  secret:pos(14.65,-3.22,5.4),flower:pos(14.65,-3.22,5.4),exitPoint:pos(58,0,5.4)
})
