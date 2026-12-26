import {bank,mirror,pos,route} from './types'

const vault=pos(20,-2.45)
export const cave=route({
  id:'meadow-5',number:5,
  lands:[bank(-2,9,6),bank(14,25,6),bank(18.6,21.4,2.2,0,-5.3),
    bank(30,44,6),bank(50,61,6),bank(66,71,5)],
  buds:[],clouds:[],
  checkpoints:[pos(0),pos(15.2),pos(31.3),pos(51),pos(67.1)],
  exitPoint:pos(69.7),secret:vault,flower:pos(20,-5.3),
  puzzle:{steps:[
    {socket:pos(2.5),circuit:{mirrors:[mirror(5,0,2)],receiver:pos(5,-2.2)},
      bridge:{from:pos(9),to:pos(14),kind:'prism'}},
    {socket:pos(16.8),circuit:{mirrors:[mirror(20,0,2),mirror(20,2,3)],receiver:pos(23,2),vault},
      bridge:{from:pos(25),to:pos(30),kind:'prism'}},
    {socket:pos(33,1.2),circuit:{mirrors:[mirror(37,1.2,1),mirror(37,-1.2,3),mirror(40,-1.2,2)],
      receiver:pos(40,1.2)},bridge:{from:pos(44),to:pos(50),kind:'prism'}},
    {socket:pos(52.5,-1.6),circuit:{mirrors:[mirror(54.7,-1.6,3),mirror(54.7,1.5,2),
      mirror(57.5,1.5,1),mirror(57.5,-.94,1)],receiver:pos(59.5,-.94)},
      bridge:{from:pos(61),to:pos(66),kind:'prism'}}
  ]}
})
