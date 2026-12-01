import { ref, computed, watch } from 'vue';
import type { LignePanier, Plat } from '@/types/gargote';
import { ecrire, lire } from '@/services/stockage';

// Déclaré EN DEHORS de la fonction : un seul panier pour toute l'application
const lignes = ref<LignePanier[]>([]);
let surveillanceInstallee = false;

export function estPanier(x: unknown): x is LignePanier[] {
  return Array.isArray(x) && x.every((ligne: unknown) => {
    if (typeof ligne !== 'object' || ligne === null) return false;
    if (!('plat' in ligne) || !('quantite' in ligne)) return false;

    const ligneInconnue = ligne as Record<string, unknown>;
    const plat = ligneInconnue.plat;
    const quantite = ligneInconnue.quantite;

    return typeof quantite === 'number'
      && Number.isFinite(quantite)
      && typeof plat === 'object'
      && plat !== null
      && 'id' in plat
      && 'prix' in plat
      && typeof (plat as Record<string, unknown>).id === 'number'
      && typeof (plat as Record<string, unknown>).prix === 'string';
  });
}

export async function restaurerPanier(): Promise<void> {
  lignes.value = await lire<LignePanier[]>('panier', [], estPanier);

  if (!surveillanceInstallee) {
    watch(lignes, async (valeur) => {
      await ecrire('panier', valeur);
    }, { deep: true });
    surveillanceInstallee = true;
  }
}

export function usePanier() {
  function ajouter(plat: Plat): void {
    const ligneExistante = lignes.value.find((ligne) => ligne.plat.id === plat.id);

    if (ligneExistante) {
      ligneExistante.quantite += 1;
      return;
    }

    lignes.value.push({ plat, quantite: 1 });
  }

  function changerQuantite(platId: number, delta: number): void {
    const ligne = lignes.value.find((l) => l.plat.id === platId);

    if (!ligne) return;

    ligne.quantite += delta;

    if (ligne.quantite <= 0) {
      lignes.value = lignes.value.filter((l) => l.plat.id !== platId);
    }
  }

  function vider(): void {
    lignes.value = [];
  }

  const nombreArticles = computed(() =>
    lignes.value.reduce((total, ligne) => total + ligne.quantite, 0)
  );

  const total = computed(() =>
    lignes.value.reduce((somme, ligne) => somme + Number(ligne.plat.prix) * ligne.quantite, 0)
  );

  return { lignes, ajouter, changerQuantite, vider, nombreArticles, total };
}
