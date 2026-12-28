import { bank, pos, route } from './types'

// The beds rise above each other. Only the dry land is permanent. Irrigated
// crossings, the staircase and the northern nursery are managed by Rain.
export const rain=route({
  id:'meadow-12',number:12,journey:'rain',clouds:[],buds:[],
  checkpoints:[pos(0),pos(10.98,0,.65),pos(24.85,0,1.3),pos(37,0,1.95)],
  lands:[bank(-2.3,5,4.6),bank(10,18.6,5.4,.65),bank(10.5,13.1,2.15,1.28,-6.1),
    bank(24,30.5,5.4,1.3),bank(35.5,44,5.4,1.95),bank(50,55,4.6,3.75)],
  secret:pos(11.8,-5.1,1.28),flower:pos(11.8,-6.15,1.28),exitPoint:pos(52.44,0,3.75)
})
