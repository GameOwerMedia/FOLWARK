import type {World} from './World';
export function bulletin(w:World,text:string){w.regime.official.unshift({day:w.day,text});w.regime.official=w.regime.official.slice(0,60)}
/** Chronicle always keeps the truth. A censored bulletin may print a cover instead. */
export function publish(w:World,truth:string,cover?:string){
 w.log(truth);
 bulletin(w,w.regime.press==='censored'&&cover?cover:truth);
}
