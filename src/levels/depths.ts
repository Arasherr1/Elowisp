import { bank,pos,route } from './types'

export const realms=[
  {name:'Luminous Caverns',color:0x67ddeb,mission:'Send the star to the spring.',ending:'The mountain drinks again.',
    palette:[0x080f22,0x222b65,0x536dd1,0x67ddeb,0xd6ffff],height:[0,.8,1.75,2.25,3],bend:[.55,-1.15,1.25,-.88]},
  {name:'Crimson Silk',color:0xff4877,mission:'Stay to tighten the first thread.',ending:'A single thread wakes the garden.',
    palette:[0x180810,0x4c102a,0xa71d49,0xff4877,0xffd2de],height:[0,.2,1.2,1.1,2],bend:[0,.55,-.88,.68]},
  {name:'Astral Ocean',color:0x42c5ce,mission:'Wake the bell with Stay.',ending:'Across the dark, a voice answers.',
    palette:[0x04141d,0x124b60,0x42c5ce,0xa653da,0xe0fcff],height:[0,1.2,2.6,1.8,3],bend:[-1,1.6,-2,1.08]},
  {name:'Ember Depths',color:0xff972f,mission:'Stay draws heat from the stone.',ending:'Two lights rise. A thousand fly home.',
    palette:[0x180c13,0x592026,0xc74825,0xff972f,0xffe49b],height:[0,.15,.62,1,3.6],bend:[0,.6,-.74,0]}
] as const

// Each second path belongs to its already shipped gate. Never append the
// aliases to the ordered network catalog or renumber a recording checkpoint.
export const lips=[4.5,16,29,39],shores=[10,23,35,46]
export const depths=realms.map(({height:h},i)=>route({
  id:'meadow-'+(12+i),number:12+i,journey:'depths',clouds:[],buds:[],
  checkpoints:[pos(0),pos(11,0,h[1]),pos(24,0,h[2])],
  lands:[bank(-2.5,lips[0],4.8),bank(10,lips[1],5.4,h[1]),bank(23,lips[2],5.4,h[2]),
    bank(35,lips[3],4.6,h[3]),bank(46,53,5.2,h[4]),bank(11.5,14.5,2.6,h[1]+.53,-7.8)],
  secret:pos(13,-6.6,h[1]+.53),flower:pos(13,-8,h[1]+.53),exitPoint:pos(50.5,0,h[4])
}))

// One silhouette source for the map and the portal's 15 by 15 bit mask.
export const emblems=[
  ['...#...','..###..','.#####.','#######','..#.#..','.#.#.#.','..###..'],
  ['#..#..#','.#####.','.#.#.#.','#######','.#.#.#.','.#####.','#..#..#'],
  ['...#...','..###..','.#####.','#######','.#.#.#.','#..#..#','.##.##.'],
  ['#.....#','##.#.##','#######','.#####.','..###..','.#.#.#.','#..#..#']
]
export const masks=emblems.map(rows=>Int32Array.from({length:15},(_,y)=>{
  let bits=0
  for(let x=0;x<7;x++)if(rows[y>>1]?.[x]==='#')bits|=3<<(2*x)
  return bits
}))
