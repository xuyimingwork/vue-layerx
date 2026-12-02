export interface Member {
  id: string
  name: string
  role: string
}

export const members: Member[] = [
  { id: '1', name: 'Alice', role: 'roleProduct' },
  { id: '2', name: 'Bob', role: 'roleEngineering' },
  { id: '3', name: 'Carol', role: 'roleDesign' },
  { id: '4', name: 'Dave', role: 'roleEngineering' },
]
