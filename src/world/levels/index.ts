import type RAPIER from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';
import type { Level } from '../Level';
import { Bahay } from './Bahay';
import { Gubat } from './Gubat';
import { Hiraya } from './Hiraya';
import { Itaas } from './Itaas';
import { SanRoque } from './SanRoque';

export const LEVEL_IDS = ['bahay', 'san-roque', 'gubat', 'hiraya', 'itaas', 'uwi'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export function createLevel(id: LevelId, physics: RAPIER.World, scene: THREE.Scene): Level {
  switch (id) {
    case 'bahay': return new Bahay(physics, scene, false);
    case 'uwi': return new Bahay(physics, scene, true);
    case 'san-roque': return new SanRoque(physics, scene);
    case 'gubat': return new Gubat(physics, scene);
    case 'hiraya': return new Hiraya(physics, scene);
    case 'itaas': return new Itaas(physics, scene);
  }
}
