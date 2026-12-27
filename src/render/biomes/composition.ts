import type { Planting, TreeArchetype } from './botany'

// World intervals are shared by the skyline, near trees and the bank.
// The camera can enter from either side without moving the trees.
export interface CompositionProfile {
  openings:readonly [center:number,radius:number][]
  anchors:readonly [x:number,height:number,kind:TreeArchetype,direction:number][]
}
export const moon:CompositionProfile={
  openings:[[2.5,2.8],[12,1.8],[23.6,3.9],[39.7,3.1],[55.6,2.9]],
  anchors:[[-4.2,10,'elder',1],[7.5,8.2,'moonwood',-1],[18.74,11.3,'elder',-1],
    [30.8,9.3,'moonwood',-1],[35.1,6.7,'willow',-1],[45.2,10.6,'elder',-1],
    [50.1,5.4,'snag',-1],[61.1,9.3,'moonwood',-1]]
}
export function plantings(profile:CompositionProfile,seed:number):Planting[]{
  return profile.anchors.map(([x,height,kind,side],i)=>({
    kind,x,y:-.58,z:-9.84-.74*Math.sin(x),height,side,seed:seed*79+i*113
  }))
}
