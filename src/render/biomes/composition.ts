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

// Intervals protect the aqueduct, mills, shrines, streams, gates and bridges.
// Keep the returning routes separate even when they share a shore palette.
export const compositions:CompositionProfile[]=[
  {openings:[[1.5,3],[10,2.1],[21,3.4],[30,3.2],[44,3.1]],anchors:[
    [-3.7,6.8,'willow',1],[6.4,4.4,'sapling',-1],[14,7.9,'elder',-1],[17,4.1,'sapling',1],
    [25.6,5.9,'willow',-1],[34.3,7.3,'maple',1],[39.6,4.8,'snag',-1],[49.7,8.1,'willow',1]]},
  {openings:[[3,3],[13,4.2],[24,2.3],[33,4.4],[53,4.5]],anchors:[
    [-4,5.5,'wind',1],[6.6,3.8,'sapling',1],[19,4.4,'wind',1],[28,3.3,'snag',1],
    [39,5.6,'wind',1],[45.9,3.9,'maple',1],[59.1,5.4,'wind',1]]},
  {openings:[[0,3],[18,5],[32,3.8],[42,2]],anchors:[
    [-6,6.4,'maple',1],[5.7,5.4,'wind',1],[11.8,4,'snag',1],[24.4,4.1,'sapling',-1],
    [27.8,6.3,'wind',-1],[37.5,4.4,'maple',1],[46.1,5,'snag',1]]},
  moon,
  {openings:[[3,3],[19,4.1],[45,5],[62,4]],anchors:[]},
  {openings:[[1,3],[18,3.2],[36,4],[55,4]],anchors:[
    [-6,5.1,'fir',1],[-3,6.7,'fir',-1],[6.4,4.6,'snag',1],[10,6.8,'fir',1],
    [13.4,3.5,'fir',1],[22.7,7.1,'fir',-1],[27,4.2,'snag',1],[30.2,5.6,'fir',-1],
    [42,4.8,'wind',-1],[46.6,7.2,'fir',1],[50,4,'fir',1],[61,6.7,'fir',-1],[66,4.2,'snag',1]]},
  {openings:[[1,2.3],[8.6,4],[21,3.1],[31,3.6],[41,2.7],[56,8]],anchors:[
    [-4.2,7.2,'maple',1],[3.7,6.2,'maple',-1],[14,9.5,'elder',1],[17.8,4.1,'sapling',1],
    [25.6,7.2,'maple',-1],[36.7,8.5,'elder',-1],[45.5,6.6,'wind',1]]},
  {openings:[[-2,2.6],[5,1.8],[14,3.2],[22,1.8],[29,3.7],[39.5,2]],anchors:[
    [-6,7.2,'willow',1],[1.6,6.6,'cypress',1],[8.1,4.3,'snag',1],[18.8,7.9,'cypress',-1],
    [24.3,5.3,'willow',-1],[34.4,7.4,'cypress',-1],[43.2,6.2,'willow',1]]},
  {openings:[[1,4],[15,4.6],[31,4.1]],anchors:[
    [-5.6,5.8,'wind',1],[6,4.8,'maple',1],[9.7,3.5,'snag',1],[21,5.6,'wind',1],
    [25.4,4.6,'fir',1],[36.9,5.4,'wind',1]]},
  {openings:[[2,3],[13,2.8],[26,2.5],[38,3.4]],anchors:[]},
  {openings:[[0,3],[12,3.5],[28,4.3],[39,3.7]],anchors:[
    [-4.8,5.4,'fir',-1],[5.9,4.5,'snag',1],[17.2,6.3,'fir',1],[20.3,3.8,'fir',1],
    [23.1,4.1,'wind',1],[34.1,4.3,'snag',1],[44.7,5.8,'fir',-1]]}
]

export function clearing(profile:CompositionProfile,x:number){
  return profile.openings.some(([center,radius])=>Math.abs(x-center)<radius)
}
