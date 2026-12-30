import * as T from 'three';
import {wheels} from './wheels.js';
import {interior} from './interior.js';
import {exterior} from './exterior.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
export function build(initial=false){
 let car=new T.Group();car.name="Ford Mondeo BA7";exterior(car,!initial);wheels(car);if(!initial)interior(car);return car
}
export async function download(car){
 const data=await new GLTFExporter().parseAsync(car,{binary:true,onlyVisible:true});
 let a=document.createElement('a');a.download='Mondeo-2008.glb';a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
