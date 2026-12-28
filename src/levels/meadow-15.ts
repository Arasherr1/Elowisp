import { bank,pos,route } from './types'

export const memory=route({
  id:'meadow-15',number:15,journey:'memory',clouds:[],buds:[],
  checkpoints:[pos(0),pos(11),pos(23),pos(31),pos(39),pos(47),pos(60)],
  lands:[
    bank(-2.3,5.65,4.8),bank(10,18.9,5.6),bank(15.42,19.2,3,0,7.9),
    bank(22.1,26.9,4.8),bank(30.2,34.9,5.2),bank(38.2,42.9,5),
    bank(46.2,54.55,5.5),bank(59.1,63.25,5.4),bank(67,72.4,4.2)
  ],
  secret:pos(17.55,7.8),flower:pos(17.55,7.8),exitPoint:pos(70.4)
})

export type Script={
  id:string
  nodes:ReturnType<typeof pos>[]
  paths:number[][]
  stone:number
}
export const scripts:Script[]=[
  {id:'shore',stone:0,nodes:[pos(1.7),pos(4.43)],paths:[[0,1]]},
  {id:'fork',stone:1,nodes:[pos(12.3),pos(14.64,-1.48),pos(14.64,1.53),pos(17.42,-.46),pos(17.42,1.81)],
    paths:[[0,1,3],[0,2,4]]},
  {id:'first-dawn',stone:5,nodes:[pos(48.21),pos(49.9,1.48),pos(51.6,-.38),pos(53.42,1.4)],
    paths:[[0,1,2,3]]}
]
export const fragments=[pos(25,-1.2),pos(32.57,1.22),pos(41,-1.2)]
export const spans=[
  [5.6,10.05],[18.85,22.15],[26.85,30.25],[34.85,38.25],[42.85,46.25],
  [54.5,59.15],[63.2,67.05]
] as const
