// Each skyline is a sequence of surveyed heights, at authored world positions. Keeping
// the broad forms here lets a low-detail mesh pass through the same summits.
type Triple = readonly [number, number, number]
export type Landmark = 'aqueduct'|'terraces'|'sanctuary'|'greatwood'|'cathedral'|'glacier'
  |'heartwood'|'causeway'|'pillars'|'vault'|'summit'|'cisterns'|'orangery'|'orrery'|'tideline'
export interface Profile {
  feature: Landmark
  seed: number
  distances: readonly [far:number, middle:number, lower:number]
  skyline: readonly number[]
  peaks: readonly number[]
  geology:'alpine'|'mesa'|'fold'|'pasture'|'karst'
  // Elevation range of the middle escarpment and the foot of the valley.
  hills: [number,number]
  slope: [number,number]
  erosion: number
  stone: Triple
  foliage: [number,number]
  mist: number
  sun: [number,number]
  clouds: number
  trees: 'broad'|'fir'|'cypress'|'none'
  life: 'birds'|'moths'|'spores'|'dust'|'snow'|'seeds'|'herons'
  // Major points of interest in world x. Their base heights come from the land.
  sites: readonly number[]
  stands: Triple
}

export const profiles: readonly Profile[] = [
  {
    feature:'aqueduct',seed:235,distances:[37,26,15],skyline:[5.3,9.4,4.7,7.9,5.7,9,6,8.1],
    peaks:[-16,-6,5,16,26,39,55,72],geology:'fold',
    hills:[2.7,6.1],slope:[.3,2.4],erosion:.64,
    stone:[0x285876,0x438997,0xa2ceb8],foliage:[0x16665e,0x87c96b],mist:0xc3eeed,
    sun:[-8,9.9],clouds:.34,trees:'broad',life:'birds',sites:[1.5,21,44],stands:[22,40,69]
  },{
    feature:'terraces',seed:541,distances:[38,28,16],skyline:[7.4,4,5.1,7.2,3.6,4.7,7.3,5.1,6],
    peaks:[-20,-8,2,11,24,35,43,56,72],geology:'pasture',
    hills:[1.9,4.6],slope:[.72,2.36],erosion:.3,
    stone:[0x376c72,0x709893,0xced7ad],foliage:[0x60793e,0xeace65],mist:0xf6eab8,
    sun:[7.6,10.4],clouds:.89,trees:'broad',life:'seeds',sites:[13,33,53],stands:[12,20,33]
  },{
    feature:'sanctuary',seed:164,distances:[36,24,16],skyline:[8.1,4,10,7.5,5.6,8.4,6.5],
    peaks:[-19,-4,7,16,26,34,54],geology:'mesa',
    hills:[1.7,6.4],slope:[.45,1.96],erosion:.48,
    stone:[0x452241,0x9b464a,0xffad62],foliage:[0x852d49,0xed8144],mist:0xffb496,
    sun:[-6.7,8.2],clouds:.27,trees:'broad',life:'moths',sites:[-2,18,32],stands:[14,29,54]
  },{
    feature:'greatwood',seed:791,distances:[36,25,15],skyline:[2,4,2,5,1,7,3,5,2],
    peaks:[-18,-7,5,9,20,27,42,51,69],geology:'fold',
    hills:[1.9,4.1],slope:[.3,1.5],erosion:.48,
    stone:[0x0a172c,0x16405a,0x35768a],foliage:[0x103248,0x27786f],mist:0x448f9f,
    sun:[5.8,9.4],clouds:.13,trees:'broad',life:'spores',sites:[-4,14.3,37,50],stands:[18,36,57]
  },{
    feature:'cathedral',seed:343,distances:[37,24,16],skyline:[2,4,2,3.2,1.7,4,2,4,1.8,3.8],
    peaks:[-17,-10,-1,12,21,33,44,53,61,80],geology:'karst',
    hills:[.25,3.4],slope:[.1,1],erosion:.72,
    stone:[0x170f3b,0x40367b,0x865eba],foliage:[0x1b426e,0x3188aa],mist:0x625db1,
    sun:[3,6],clouds:0,trees:'none',life:'dust',sites:[-2,15,32,52,69],stands:[5,10,16]
  },{
    feature:'glacier',seed:763,distances:[38,27,17],skyline:[7.2,11.5,6.3,8.4,12,7,11.4,8.3,12.2],
    peaks:[-18,-9,6,14,21,34,40,55,68],geology:'alpine',
    hills:[2.7,6.4],slope:[.22,2.2],erosion:.91,
    stone:[0x364b83,0x668cbc,0xaddaea],foliage:[0x344872,0xabc9dc],mist:0xceddfa,
    sun:[-8,10.2],clouds:.26,trees:'fir',life:'snow',sites:[1,18,36,55],stands:[19,34,70]
  },{
    feature:'heartwood',seed:180,distances:[36,26,16],skyline:[7,3.4,4.1,6,10.5,5.9,9,4.3,6],
    peaks:[-18,-4,9,20,26,37,52,65,75],geology:'fold',
    hills:[.88,3.42],slope:[.32,1.38],erosion:.62,
    stone:[0x552341,0x96515a,0xf49654],foliage:[0x983d34,0xfba433],mist:0xffa15f,
    sun:[-6.6,9.3],clouds:.21,trees:'broad',life:'seeds',sites:[6.6,31,46],stands:[18,37,66]
  },{
    feature:'causeway',seed:646,distances:[35,25,16],skyline:[1.9,.54,2.2,1.5,.7,2.3,1],
    peaks:[-20,-9,6,14,22,39,59],geology:'pasture',
    hills:[.28,1.45],slope:[.05,.47],erosion:.21,
    stone:[0x123647,0x31706f,0x6caaa0],foliage:[0x1c4a4e,0x427662],mist:0x85c6b9,
    sun:[-6,7],clouds:.11,trees:'cypress',life:'herons',sites:[-2,14,29],stands:[11,20,38]
  },{
    feature:'pillars',seed:377,distances:[38,25,16],skyline:[2,6,3.3,7.8,2,5.5],
    peaks:[-17,-6,9,18,34,56],geology:'mesa',
    hills:[.6,3.6],slope:[.07,.94],erosion:.7,
    stone:[0x482545,0x92515f,0xec9567],foliage:[0x6c3744,0xd58b52],mist:0xffb581,
    sun:[6.1,8.6],clouds:1.24,trees:'fir',life:'birds',sites:[1,16,31],stands:[6,14,25]
  },{
    feature:'vault',seed:813,distances:[38,27,16],skyline:[.3,2,.72,1.5,3,.2],
    peaks:[-18,-8,8,25,36,57],geology:'karst',
    hills:[.12,1.08],slope:[.06,.34],erosion:.42,
    stone:[0x0e0b26,0x221b50,0x574990],foliage:[0x222052,0x494679],mist:0x433779,
    sun:[-4,4],clouds:0,trees:'none',life:'dust',sites:[2,13,26,38],stands:[4,9,13]
  },{
    feature:'summit',seed:109,distances:[38,29,17],skyline:[6.9,10.25,5.3,9.31,6.1,10.25,5.3],
    peaks:[-21,-7,6,14,24,38,57],geology:'alpine',
    hills:[1.35,6.9],slope:[.3,1.1],erosion:.63,
    stone:[0x23204e,0x534776,0x977da0],foliage:[0x3d3565,0x9485be],mist:0x976699,
    sun:[-5,10],clouds:.39,trees:'fir',life:'snow',sites:[-5,12,28,38],stands:[8,18,28]
  },{
    feature:'cisterns',seed:1663,distances:[38,24,16],skyline:[4,7,4,10,6,8,4.5,6.3],
    peaks:[-16,-7,4,16,32,49,57,75],geology:'fold',hills:[1.8,5.5],slope:[.45,1.7],erosion:.62,
    stone:[0x1c4659,0x317071,0x8db89c],foliage:[0x153d47,0x68ae89],mist:0x92c8ce,
    sun:[-6.2,11],clouds:.35,trees:'broad',life:'spores',sites:[-3,12,27,40,53],stands:[13,28,47]
  },{
    feature:'orangery',seed:1997,distances:[37,26,16],skyline:[5.2,8.8,4.1,7,3,6,7.8,5.3],
    peaks:[-18,-3,7,15,30,45,56,79],geology:'pasture',hills:[1.5,4],slope:[.52,1.66],erosion:.32,
    stone:[0x3f364a,0x9e6352,0xd18b3d],foliage:[0x804737,0xe7af5a],mist:0xf6ce99,
    sun:[5,12.1],clouds:.24,trees:'broad',life:'seeds',sites:[-3,13,29,45,61],stands:[12,24,48]
  },{
    feature:'orrery',seed:2819,distances:[37,28,18],skyline:[2.6,4,2,3.1,1,4,2.1,4],
    peaks:[-21,-5,8,17,28,41,54,76],geology:'mesa',hills:[.31,2.1],slope:[.09,.72],erosion:.35,
    stone:[0x161e40,0x313766,0x7379a0],foliage:[0x292e4b,0x74759a],mist:0x625c95,
    sun:[-4.3,6.15],clouds:.09,trees:'none',life:'moths',sites:[-6,12,27,43,64],stands:[8,17,27]
  },{
    feature:'tideline',seed:3323,distances:[38,28,18],skyline:[.47,1.41,.31,.67,1.12,.39,1.84,.5],
    peaks:[-19,-8,4,20,33,50,61,79],geology:'fold',hills:[.05,.45],slope:[.03,.17],erosion:.14,
    stone:[0x262842,0x485784,0x8a8caf],foliage:[0x26365b,0x6685b2],mist:0x898ab8,
    sun:[1.45,5],clouds:.11,trees:'none',life:'seeds',sites:[1,18,33,47,65],stands:[5,9,13]
  }
]
