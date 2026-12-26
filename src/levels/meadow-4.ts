import {bank,pos,route} from './types'

const crown=pos(21,-5,4.7)
export const forest=route({
  id:'meadow-4', number:4,
  lands:[
    bank(-2,6), bank(7.1,13,4,2.4), bank(18,27,4.6,2.4),
    bank(19.5,22.5,2.4,4.7,-5),
    bank(34,40,4,.8), bank(41,45,4,3.2,.6), bank(51,58,4,3.2,-1)
  ],
  buds:[], clouds:[],
  checkpoints:[pos(0),pos(8.5,0,2.4),pos(19,0,2.4),pos(35.3,0,.8),pos(52.5,-1,3.2)],
  exitPoint:pos(56.4,-1,3.2),secret:crown,flower:crown,
  puzzle:{
    springs:[pos(4.8),pos(21,-1.55,2.4),pos(38.8,.6,.8)],
    steps:[
      {socket:pos(11.8,0,2.4),bridge:{from:pos(13,0,2.4),to:pos(18,0,2.4),kind:'vine'}},
      {socket:pos(25.6,0,2.4),bridge:{from:pos(27,0,2.4),to:pos(34,0,.8),kind:'spirit'}},
      {socket:pos(43.9,.6,3.2),bridge:{from:pos(45,.6,3.2),to:pos(51,-1,3.2),kind:'vine'}}
    ]
  }
})
