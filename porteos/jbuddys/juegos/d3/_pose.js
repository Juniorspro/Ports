import { crearBase, THREE } from './base.js';
export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({ contenedor, mascota, sonido, id: 'pose', titulo: 'p', ayuda: 'a', fondo: 0xddeeff });
  J.camera.position.set(0, 1.4, 4); J.camera.lookAt(0, 0.6, 0);
  J.malla(new THREE.BoxGeometry(0.05, 3, 0.05), J.mat(0xff0000), 1, 1, 0); // eje +x rojo
  const pet = await J.cargarMascota({ alto: 1.2, anim: 'correr' });
  J.arrancar(() => {});
  return J.fin;
}
