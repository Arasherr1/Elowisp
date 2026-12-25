export type SaveData={
  v:1
  unlockedLevel:number
  checkpoint:{level:string,stone:number}|null
  flowers:string[]
  planted:{spot:string,flower:string}[]
  awakened:string[]
  plantedAt:number
}
export function fresh():SaveData {
  return {v:1,unlockedLevel:1,checkpoint:null,flowers:[],planted:[],awakened:[],plantedAt:0}
}
