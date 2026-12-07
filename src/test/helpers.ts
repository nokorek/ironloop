import { LIBRARY } from '../data/exercises'
export { LIBRARY }
export const EX = (id: string) => LIBRARY.find((e) => e.id === id)!
