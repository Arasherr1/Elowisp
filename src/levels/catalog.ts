import { rain } from './meadow-12'
import { amber } from './meadow-13'
import { moon } from './meadow-14'
import { memory } from './meadow-15'
import { river } from './meadow-1'
import { wind } from './meadow-2'
import { summit } from './meadow-3'
import { forest } from './meadow-4'
import { cave } from './meadow-5'
import { frozen } from './meadow-6'
import { tree } from './meadow-7'
import { marsh } from './meadow-8'
import { cliffs } from './meadow-9'
import { echo } from './meadow-10'
import { dawn } from './meadow-11'

// Order defines the v1 progression ranks. See destinations.ts for the forest. IDs and checkpoint indices are durable save keys.
export const catalog=[
  {level:river,name:'River',color:0x95ede0,gate:{x:1.56,z:0},ending:'The river runs clear.'},
  {level:wind,name:'Wind',color:0xfcde8d,gate:{x:-3.52,z:.18},ending:'Seeds ride the wind home.'},
  {level:summit,name:'Moth',color:0xff998c,gate:{x:4,z:.2},ending:'A friend among the stars.'},
  {level:forest,name:'Glowing Forest',color:0x63f0bc,gate:{x:-9.1,z:0},ending:'The sleeping grove stirs.'},
  {level:cave,name:'Crystal Cave',color:0xd4aeff,gate:{x:-13.4,z:1.4},ending:'The crystals sing again.'},
  {level:frozen,name:'Frozen Forest',color:0xc6ecff,gate:{x:9.2,z:1.3},ending:'The first buds break the ice.'},
  {level:tree,name:'Tree of Life',color:0xffdf70,gate:{x:13.5,z:-.6},ending:'The forest remembers your light.'},
  {level:marsh,name:'Still Marsh',color:0x72efd2,gate:{x:-18.3,z:0},ending:'A glimmer of your own.'},
  {level:cliffs,name:'Wind Cliffs',color:0xffb366,gate:{x:18.3,z:0},ending:'Follow the leaves into the mountain.'},
  {level:echo,name:'Echo Cavern',color:0xc79bff,gate:{x:-22.5,z:1.24},ending:'The mountain remembers each song.'},
  {level:dawn,name:'Dawn Summit',color:0xffdc83,gate:{x:22.5,z:1.22},ending:'Now we each carry the dawn.'},
  {level:rain,mission:'Bring rain back to three terraces.',name:'Rain Gardens',color:0x87dfce,gate:{x:-26.8,z:.48},ending:'Rain finds the sleeping roots.'},
  {level:amber,mission:'Open the roof for the sleeping Seed Tree.',name:'Amber Conservatory',color:0xffb558,gate:{x:-31.1,z:-1.72},ending:'A seed remembers the sky.'},
  {level:moon,mission:'Guide the lost moths to the lantern.',name:'Moonshadow Observatory',color:0xbabaff,gate:{x:-35.4,z:-1.72},ending:'Small wings find their way by moonlight.'},
  {level:memory,mission:'Piece together the first dawn.',name:'Sea of Memories',color:0xffdea7,gate:{x:-39.7,z:.48},ending:'We carry the first dawn home.'}
]
export const levels=catalog.map(entry=>entry.level)
