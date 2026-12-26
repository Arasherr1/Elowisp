import {bank,pos,route} from './types'

const falls=pos(16,-2.95)
export const frozen=route({
  id:'meadow-6',number:6,
  lands:[bank(-2,25,6),bank(14.5,17.5,3.5,0,-4.75),bank(30,38,4),
    bank(39,47,5,2.2),bank(53,63,5,2.2)],
  buds:[],clouds:[],
  checkpoints:[pos(0),pos(9),pos(21.8),pos(31.5),pos(40.3,0,2.2),pos(54.4,0,2.2)],
  exitPoint:pos(61.5,0,2.2),secret:falls,flower:pos(16,-5.3),
  puzzle:{
    waterfall:falls,
    ice:[bank(10,15,5.92),bank(31.9,36,3.98),bank(54.8,60,4.94,2.2)],
    springs:[pos(36.9)],
    steps:[
      {socket:pos(5.5),wall:pos(6.55)},
      {socket:pos(18.7),wall:pos(19.8)},
      {socket:pos(23.9),bridge:{from:pos(25),to:pos(30),kind:'vine'}},
      {socket:pos(33.5),wall:pos(34.7)},
      {socket:pos(45.15,0,2.2),wall:pos(46.35,0,2.2),
        bridge:{from:pos(47,0,2.2),to:pos(53,0,2.2),kind:'vine'}},
      {socket:pos(56.9,0,2.2),wall:pos(58.1,0,2.2)}
    ]
  }
})
